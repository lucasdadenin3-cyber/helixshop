import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { INITIAL_CATALOG } from '../data/catalog';
import {
  auth,
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
} from '../firebaseConfig';
import type {
  BalanceLog,
  OrderRecord,
  ProductItem,
  TopupRequest,
  UserBanStatus,
  UserProfile,
} from '../types/shop';
import {
  checkUserBanState,
  computeEffectiveStock,
  consumeAccountFromPool,
  executePurchaseCalculation,
  filterDeletedCatalogFallback,
  generateTransferMemo,
  mapFirebaseAuthError,
  resolveLocalCatalogProducts,
} from '../utils/shopLogic';

// ============================================================================
// REALTIME STORAGE & CROSS-TAB BROADCAST CHANNEL
// ============================================================================
const LS_USERS = 'helix_bf_users_v2';
const LS_SESSION = 'helix_bf_session_v2';
const LS_PRODUCTS = 'helix_bf_products_v3';
const LS_PRODUCTS_SEEDED = 'helix_bf_products_seeded_v3';
const LS_FB_PRODUCTS_SEEDED = 'helix_bf_fb_seeded_v3';
const LS_FB_DELETED_IDS = 'helix_bf_fb_deleted_ids_v3';
const LS_ORDERS = 'helix_bf_orders_v2';
const LS_LOGS = 'helix_bf_balance_logs_v2';
const LS_TOPUPS = 'helix_bf_topups_v2';
const LS_DEV_AUTH = 'helix_bf_dev_session_v2';

const localListeners = new Set<() => void>();
let channel: BroadcastChannel | null = null;

if (typeof window !== 'undefined') {
  if ('BroadcastChannel' in window) {
    channel = new BroadcastChannel('helix_bf_realtime_channel');
    channel.onmessage = () => {
      localListeners.forEach((cb) => cb());
    };
  }
  window.addEventListener('storage', () => {
    localListeners.forEach((cb) => cb());
  });
}

function notifyRealtimeListeners() {
  localListeners.forEach((cb) => cb());
  if (channel) {
    try {
      channel.postMessage({ ts: Date.now() });
    } catch {
      // Ignore closed channel
    }
  }
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeProduct(item: ProductItem): ProductItem {
  const pool = Array.isArray(item.accountPool) ? item.accountPool : [];
  const manualStock = Number.isFinite(item.manualStock) ? Math.max(0, Math.floor(item.manualStock)) : 0;
  const normalized: ProductItem = {
    id: item.id,
    title: item.title,
    category: item.category,
    categoryLabel: item.categoryLabel,
    game: item.game === 'Roblox' || item.category === 'acc-roblox-random' ? 'Roblox' : 'Blox Fruits',
    specs: item.specs,
    price: item.price,
    usesAccountPool: item.usesAccountPool,
    accountPool: pool,
    manualStock,
    stock: computeEffectiveStock({
      usesAccountPool: item.usesAccountPool,
      accountPool: pool,
      manualStock,
    }),
    image: item.image,
    isService: item.isService,
    deliveryNote: item.deliveryNote,
  };
  if (typeof item.originalPrice === 'number' && Number.isFinite(item.originalPrice)) {
    normalized.originalPrice = item.originalPrice;
  }
  if (Array.isArray(item.fruitOptions) && item.fruitOptions.length > 0) {
    normalized.fruitOptions = item.fruitOptions;
  }
  return normalized;
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: string }).code || '';
  const message = (err as { message?: string }).message || '';
  return code === 'permission-denied' || message.toLowerCase().includes('missing or insufficient permissions');
}

function hasLocalSeedFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function setLocalSeedFlag(key: string): void {
  try {
    window.localStorage.setItem(key, '1');
  } catch {
    // Ignore
  }
}

function ensureLocalProducts(): ProductItem[] {
  const existing = readStorage<ProductItem[] | null>(LS_PRODUCTS, null);
  const resolved = resolveLocalCatalogProducts({
    existing,
    hasSeededBefore: hasLocalSeedFlag(LS_PRODUCTS_SEEDED),
    initialCatalog: INITIAL_CATALOG,
  });

  if (resolved.shouldPersistSeed) {
    const normalized = resolved.products.map(normalizeProduct);
    writeStorage(LS_PRODUCTS, normalized);
    setLocalSeedFlag(LS_PRODUCTS_SEEDED);
    return normalized;
  }

  if (Array.isArray(existing) && !hasLocalSeedFlag(LS_PRODUCTS_SEEDED)) {
    setLocalSeedFlag(LS_PRODUCTS_SEEDED);
  }

  return resolved.products.map(normalizeProduct);
}

function toIsoString(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (
    typeof val === 'object' &&
    val !== null &&
    'toDate' in val &&
    typeof (val as { toDate: () => Date }).toDate === 'function'
  ) {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function normalizeUserDoc(uid: string, data: Record<string, unknown>): UserProfile {
  const banStatus = (data.banStatus as UserBanStatus) || 'active';
  return {
    uid,
    email: String(data.email || ''),
    displayName: String(data.displayName || 'Người chơi Blox Fruits'),
    savedPassword: data.savedPassword ? String(data.savedPassword) : undefined,
    balance: Number(data.balance ?? 0),
    role: data.role === 'admin' ? 'admin' : 'user',
    banStatus,
    banUntil: data.banUntil ? String(data.banUntil) : null,
    banReason: data.banReason ? String(data.banReason) : undefined,
    createdAt: toIsoString(data.createdAt),
  };
}

// ============================================================================
// DEV SESSION & BUILT-IN DEV SELF WALLET (NO LOGIN/REGISTER REQUIRED)
// ============================================================================

export const DEV_OWNER_UID = 'dev_owner';

function createDefaultDevProfile(): UserProfile {
  return {
    uid: DEV_OWNER_UID,
    email: 'dev@helixshop.vn',
    displayName: 'Dev (Bản thân)',
    balance: 0,
    role: 'admin',
    banStatus: 'active',
    banUntil: null,
    createdAt: new Date().toISOString(),
  };
}

export function ensureLocalDevOwner(users: UserProfile[]): UserProfile[] {
  if (users.some((u) => u.uid === DEV_OWNER_UID)) {
    return users;
  }
  const updated = [createDefaultDevProfile(), ...users];
  writeStorage(LS_USERS, updated);
  return updated;
}

export function subscribeDevProfile(onDevProfile: (profile: UserProfile) => void): () => void {
  if (isFirebaseConfigured && db) {
    if (!auth?.currentUser) {
      onDevProfile(createDefaultDevProfile());
      return () => {};
    }

    const devRef = doc(db, 'users', DEV_OWNER_UID);
    return onSnapshot(
      devRef,
      (snap) => {
        if (snap.exists()) {
          onDevProfile(normalizeUserDoc(snap.id, snap.data() as Record<string, unknown>));
        } else {
          onDevProfile(createDefaultDevProfile());
        }
      },
      () => {
        onDevProfile(createDefaultDevProfile());
      },
    );
  }

  const emit = () => {
    const users = ensureLocalDevOwner(readStorage<UserProfile[]>(LS_USERS, []));
    const found = users.find((u) => u.uid === DEV_OWNER_UID) || createDefaultDevProfile();
    onDevProfile(found);
  };
  emit();
  localListeners.add(emit);
  return () => {
    localListeners.delete(emit);
  };
}

export function getSavedDevAuth(): boolean {
  try {
    return window.sessionStorage.getItem(LS_DEV_AUTH) === '1';
  } catch {
    return false;
  }
}

export function setSavedDevAuth(enabled: boolean): void {
  try {
    if (enabled) {
      window.sessionStorage.setItem(LS_DEV_AUTH, '1');
    } else {
      window.sessionStorage.removeItem(LS_DEV_AUTH);
    }
  } catch {
    // Ignore
  }
}

// ============================================================================
// AUTHENTICATION & USER PROFILE SUBSCRIPTION (WITH REALTIME BAN ENFORCEMENT)
// ============================================================================

export function subscribeAuthAndProfile(
  onProfileChange: (profile: UserProfile | null, authReady: boolean, banNotice?: string) => void,
): () => void {
  if (isFirebaseConfigured && auth && db) {
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (!firebaseUser) {
        onProfileChange(null, true);
        return;
      }

      const userRef = doc(db!, 'users', firebaseUser.uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          await setDoc(userRef, {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Player',
            balance: 0,
            role: 'user',
            banStatus: 'active',
            banUntil: null,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.error('Lỗi khởi tạo hồ sơ người dùng:', err);
      }

      unsubProfile = onSnapshot(
        userRef,
        async (docSnap) => {
          if (!docSnap.exists()) {
            onProfileChange(null, true);
            return;
          }
          const profile = normalizeUserDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
          const banCheck = checkUserBanState(profile);
          if (banCheck.isBanned) {
            await signOut(auth!);
            onProfileChange(null, true, banCheck.message || 'Tài khoản đang bị khóa.');
            return;
          }
          onProfileChange(profile, true);
        },
        (error) => {
          if (isPermissionDeniedError(error)) {
            handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
          }
          onProfileChange(null, true);
        },
      );
    });

    return () => {
      if (unsubProfile) unsubProfile();
      unsubAuth();
    };
  }

  // Local Realtime Mode
  const emit = () => {
    const uid = readStorage<string | null>(LS_SESSION, null);
    if (!uid) {
      onProfileChange(null, true);
      return;
    }
    const users = readStorage<UserProfile[]>(LS_USERS, []);
    const found = users.find((u) => u.uid === uid);
    if (!found) {
      onProfileChange(null, true);
      return;
    }
    const banCheck = checkUserBanState(found);
    if (banCheck.isBanned) {
      window.localStorage.removeItem(LS_SESSION);
      onProfileChange(null, true, banCheck.message || 'Tài khoản đang bị khóa.');
      return;
    }
    onProfileChange(found, true);
  };

  emit();
  localListeners.add(emit);
  return () => {
    localListeners.delete(emit);
  };
}

export async function registerWithEmail(input: {
  displayName: string;
  email: string;
  password: string;
}): Promise<UserProfile> {
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanName = input.displayName.trim();

  if (isFirebaseConfigured && auth && db) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, input.password);
      await updateProfile(cred.user, { displayName: cleanName });

      const userRef = doc(db, 'users', cred.user.uid);
      const existingSnap = await getDoc(userRef);
      if (!existingSnap.exists()) {
        await setDoc(userRef, {
          uid: cred.user.uid,
          email: cleanEmail,
          displayName: cleanName,
          savedPassword: input.password,
          balance: 0,
          role: 'user',
          banStatus: 'active',
          banUntil: null,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(userRef, {
          displayName: cleanName,
          savedPassword: input.password,
        });
      }

      return {
        uid: cred.user.uid,
        email: cleanEmail,
        displayName: cleanName,
        savedPassword: input.password,
        balance: 0,
        role: 'user',
        banStatus: 'active',
        banUntil: null,
        createdAt: new Date().toISOString(),
      };
    } catch (error: unknown) {
      if (isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.WRITE, 'users');
      }
      const code = (error as { code?: string })?.code || '';
      throw new Error(mapFirebaseAuthError(code));
    }
  }

  const users = readStorage<UserProfile[]>(LS_USERS, []);
  if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    throw new Error(mapFirebaseAuthError('auth/email-already-in-use'));
  }

  const newUser: UserProfile = {
    uid: `user_${Date.now()}`,
    email: cleanEmail,
    displayName: cleanName,
    savedPassword: input.password,
    balance: 0,
    role: 'user',
    banStatus: 'active',
    banUntil: null,
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  writeStorage(LS_USERS, users);
  writeStorage(LS_SESSION, newUser.uid);
  notifyRealtimeListeners();
  return newUser;
}

export async function loginWithEmail(input: {
  email: string;
  password: string;
}): Promise<void> {
  const cleanEmail = input.email.trim().toLowerCase();

  if (isFirebaseConfigured && auth && db) {
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, input.password);
      const userSnap = await getDoc(doc(db, 'users', cred.user.uid));
      if (userSnap.exists()) {
        const profile = normalizeUserDoc(userSnap.id, userSnap.data() as Record<string, unknown>);
        const banCheck = checkUserBanState(profile);
        if (banCheck.isBanned) {
          await signOut(auth);
          throw new Error(banCheck.message || 'Tài khoản của bạn đang bị khóa.');
        }
        if (!profile.savedPassword) {
          await updateDoc(doc(db, 'users', cred.user.uid), { savedPassword: input.password });
        }
      }
      return;
    } catch (error: unknown) {
      if (error instanceof Error && !('code' in error)) {
        throw error;
      }
      const code = (error as { code?: string })?.code || '';
      throw new Error(mapFirebaseAuthError(code));
    }
  }

  const users = readStorage<UserProfile[]>(LS_USERS, []);
  const userIdx = users.findIndex((u) => u.email.toLowerCase() === cleanEmail);
  if (userIdx === -1 || users[userIdx].savedPassword !== input.password) {
    throw new Error(mapFirebaseAuthError('auth/invalid-credential'));
  }

  const banCheck = checkUserBanState(users[userIdx]);
  if (banCheck.isBanned) {
    throw new Error(banCheck.message || 'Tài khoản của bạn đang bị khóa.');
  }

  // Nếu án khóa 1 ngày đã hết hạn, tự động mở khóa
  if (users[userIdx].banStatus === 'temp_1d') {
    users[userIdx] = { ...users[userIdx], banStatus: 'active', banUntil: null };
    writeStorage(LS_USERS, users);
  }

  writeStorage(LS_SESSION, users[userIdx].uid);
  notifyRealtimeListeners();
}

export async function resetPasswordByEmail(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (isFirebaseConfigured && auth) {
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      return;
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code || '';
      throw new Error(mapFirebaseAuthError(code));
    }
  }

  const users = readStorage<UserProfile[]>(LS_USERS, []);
  if (!users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    throw new Error('Không tìm thấy tài khoản nào sử dụng email này.');
  }
}

export async function logoutUser(): Promise<void> {
  if (isFirebaseConfigured && auth) {
    await signOut(auth);
    return;
  }
  window.localStorage.removeItem(LS_SESSION);
  notifyRealtimeListeners();
}

// ============================================================================
// REALTIME CATALOG SUBSCRIPTION
// ============================================================================

export async function adminSeedCatalogToFirestore(): Promise<boolean> {
  if (!isFirebaseConfigured || !db || !auth?.currentUser) return false;
  try {
    const metaRef = doc(db, 'app_meta', 'catalog');
    const metaSnap = await getDoc(metaRef);
    if (metaSnap.exists() && metaSnap.data()?.seeded === true) {
      setLocalSeedFlag(LS_FB_PRODUCTS_SEEDED);
      return false;
    }

    const existingSnap = await getDocs(query(collection(db, 'products'), limit(1)));
    if (!existingSnap.empty) {
      await setDoc(metaRef, { seeded: true, seededAt: serverTimestamp() }, { merge: true });
      setLocalSeedFlag(LS_FB_PRODUCTS_SEEDED);
      return false;
    }

    const deletedIds = readStorage<string[]>(LS_FB_DELETED_IDS, []);
    const items = filterDeletedCatalogFallback(INITIAL_CATALOG, deletedIds).map(normalizeProduct);
    await Promise.all(items.map((item) => setDoc(doc(db!, 'products', item.id), item)));
    await setDoc(metaRef, { seeded: true, seededAt: serverTimestamp() });
    setLocalSeedFlag(LS_FB_PRODUCTS_SEEDED);
    return true;
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    }
    return false;
  }
}

export function subscribeProducts(onProducts: (items: ProductItem[]) => void): () => void {
  if (isFirebaseConfigured && db) {
    const colRef = query(collection(db, 'products'), limit(100));
    const metaRef = doc(db, 'app_meta', 'catalog');

    return onSnapshot(
      colRef,
      async (snapshot) => {
        if (!snapshot.empty) {
          setLocalSeedFlag(LS_FB_PRODUCTS_SEEDED);
          const items = snapshot.docs.map((d) =>
            normalizeProduct({
              ...(d.data() as ProductItem),
              id: d.id,
            }),
          );
          onProducts(items);
          return;
        }

        const deletedIds = readStorage<string[]>(LS_FB_DELETED_IDS, []);
        let remoteSeeded = hasLocalSeedFlag(LS_FB_PRODUCTS_SEEDED);
        try {
          const metaSnap = await getDoc(metaRef);
          if (metaSnap.exists() && metaSnap.data()?.seeded === true) {
            remoteSeeded = true;
            setLocalSeedFlag(LS_FB_PRODUCTS_SEEDED);
          }
        } catch {
          // Ignore optional meta read issue
        }

        if (remoteSeeded) {
          onProducts([]);
          return;
        }

        const fallbackItems = filterDeletedCatalogFallback(INITIAL_CATALOG, deletedIds).map(
          normalizeProduct,
        );
        onProducts(fallbackItems);
      },
      (error) => {
        if (isPermissionDeniedError(error)) {
          handleFirestoreError(error, OperationType.LIST, 'products');
        }
        if (hasLocalSeedFlag(LS_FB_PRODUCTS_SEEDED)) {
          onProducts([]);
          return;
        }
        const deletedIds = readStorage<string[]>(LS_FB_DELETED_IDS, []);
        onProducts(filterDeletedCatalogFallback(INITIAL_CATALOG, deletedIds).map(normalizeProduct));
      },
    );
  }

  const emit = () => {
    onProducts(ensureLocalProducts());
  };
  emit();
  localListeners.add(emit);
  return () => {
    localListeners.delete(emit);
  };
}

// ============================================================================
// ATOMIC PURCHASE TRANSACTION (1-1 ACCOUNT POOL OR MANUAL STOCK)
// ============================================================================

export async function purchaseProductTransaction(input: {
  user: UserProfile;
  product: ProductItem;
  serviceInput?: string;
  selectedFruitId?: string;
}): Promise<OrderRecord> {
  const { user, product, serviceInput, selectedFruitId } = input;

  const resolveOrderPricing = (target: ProductItem) => {
    if (target.fruitOptions && target.fruitOptions.length > 0) {
      const matched =
        target.fruitOptions.find((f) => f.id === selectedFruitId) || target.fruitOptions[0];
      return {
        unitPrice: matched.price,
        displayTitle: `${target.title} (${matched.name})`,
        chosenFruitName: matched.name,
      };
    }
    return {
      unitPrice: target.price,
      displayTitle: target.title,
      chosenFruitName: null as string | null,
    };
  };

  if (isFirebaseConfigured && db) {
    const userRef = doc(db, 'users', user.uid);
    const productRef = doc(db, 'products', product.id);
    const orderRef = doc(collection(db, 'orders'));
    const logRef = doc(collection(db, 'balance_logs'));

    try {
      return await runTransaction(db, async (tx) => {
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists()) {
          throw new Error('Không tìm thấy hồ sơ tài khoản người dùng.');
        }
        const userData = normalizeUserDoc(userSnap.id, userSnap.data() as Record<string, unknown>);
        const banCheck = checkUserBanState(userData);
        if (banCheck.isBanned) {
          throw new Error(banCheck.message || 'Tài khoản đang bị khóa.');
        }

        const productSnap = await tx.get(productRef);
        const currentProduct = productSnap.exists()
          ? normalizeProduct({ ...(productSnap.data() as ProductItem), id: productSnap.id })
          : normalizeProduct(product);

        const { unitPrice, displayTitle, chosenFruitName } = resolveOrderPricing(currentProduct);
        const effectiveStock = computeEffectiveStock(currentProduct);
        const calc = executePurchaseCalculation({
          balance: userData.balance,
          stock: effectiveStock,
          price: unitPrice,
          quantity: 1,
        });

        if (!calc.ok) {
          throw new Error(calc.message);
        }

        let deliveredData = '';
        let nextPool = currentProduct.accountPool;
        let nextManualStock = currentProduct.manualStock;

        if (currentProduct.usesAccountPool) {
          const poolRes = consumeAccountFromPool(currentProduct.accountPool);
          if (!poolRes.ok) {
            throw new Error(poolRes.message);
          }
          deliveredData = poolRes.deliveredAccount;
          nextPool = poolRes.remainingPool;
        } else {
          nextManualStock = Math.max(0, currentProduct.manualStock - 1);
          deliveredData = chosenFruitName
            ? `Đơn #${orderRef.id.slice(-6).toUpperCase()} · ${chosenFruitName} · ${serviceInput || 'Đã tiếp nhận'}`
            : `Đơn ${currentProduct.categoryLabel} #${orderRef.id.slice(-6).toUpperCase()} · ${serviceInput || 'Đã tiếp nhận'}`;
        }

        const nextStock = currentProduct.usesAccountPool ? nextPool.length : nextManualStock;

        tx.update(userRef, { balance: calc.newBalance });

        if (productSnap.exists()) {
          tx.update(productRef, {
            accountPool: nextPool,
            manualStock: nextManualStock,
            stock: nextStock,
          });
        } else {
          tx.set(
            productRef,
            normalizeProduct({
              ...currentProduct,
              accountPool: nextPool,
              manualStock: nextManualStock,
              stock: nextStock,
            }),
          );
        }

        const orderDoc = {
          userId: user.uid,
          userEmail: user.email,
          productId: currentProduct.id,
          productTitle: displayTitle,
          category: currentProduct.category,
          orderType: currentProduct.isService ? ('service' as const) : ('account' as const),
          price: unitPrice,
          quantity: 1,
          totalAmount: calc.totalAmount,
          status: currentProduct.isService ? ('processing' as const) : ('completed' as const),
          deliveredData,
          serviceInput: serviceInput || '',
          createdAt: serverTimestamp(),
        };

        tx.set(orderRef, orderDoc);
        tx.set(logRef, {
          userId: user.uid,
          type: 'purchase',
          amount: -calc.totalAmount,
          balanceBefore: userData.balance,
          balanceAfter: calc.newBalance,
          description: `Thanh toán: ${displayTitle}`,
          createdAt: serverTimestamp(),
        });

        return {
          id: orderRef.id,
          ...orderDoc,
          createdAt: new Date().toISOString(),
        } satisfies OrderRecord;
      });
    } catch (error: unknown) {
      if (isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.WRITE, 'orders');
      }
      throw error;
    }
  }

  // Local Realtime Transaction
  const users = ensureLocalDevOwner(readStorage<UserProfile[]>(LS_USERS, []));
  const userIdx = users.findIndex((u) => u.uid === user.uid);
  if (userIdx === -1) {
    throw new Error('Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.');
  }

  const banCheck = checkUserBanState(users[userIdx]);
  if (banCheck.isBanned) {
    throw new Error(banCheck.message || 'Tài khoản đang bị khóa.');
  }

  const products = ensureLocalProducts();
  const prodIdx = products.findIndex((p) => p.id === product.id);
  if (prodIdx === -1) {
    throw new Error('Sản phẩm không tồn tại.');
  }

  const targetProduct = products[prodIdx];
  const { unitPrice, displayTitle, chosenFruitName } = resolveOrderPricing(targetProduct);
  const effectiveStock = computeEffectiveStock(targetProduct);

  const calc = executePurchaseCalculation({
    balance: users[userIdx].balance,
    stock: effectiveStock,
    price: unitPrice,
    quantity: 1,
  });
  if (!calc.ok) {
    throw new Error(calc.message);
  }

  const nowIso = new Date().toISOString();
  const orderId = `ORD_${Date.now()}`;
  let deliveredData = '';
  let nextPool = targetProduct.accountPool;
  let nextManualStock = targetProduct.manualStock;

  if (targetProduct.usesAccountPool) {
    const poolRes = consumeAccountFromPool(targetProduct.accountPool);
    if (!poolRes.ok) {
      throw new Error(poolRes.message);
    }
    deliveredData = poolRes.deliveredAccount;
    nextPool = poolRes.remainingPool;
  } else {
    nextManualStock = Math.max(0, targetProduct.manualStock - 1);
    deliveredData = chosenFruitName
      ? `Đơn #${orderId.slice(-6).toUpperCase()} · ${chosenFruitName} · ${serviceInput || 'Đã tiếp nhận'}`
      : `Đơn ${targetProduct.categoryLabel} #${orderId.slice(-6).toUpperCase()} · ${serviceInput || 'Đã tiếp nhận'}`;
  }

  const balanceBefore = users[userIdx].balance;
  users[userIdx] = {
    ...users[userIdx],
    balance: calc.newBalance,
  };

  products[prodIdx] = normalizeProduct({
    ...targetProduct,
    accountPool: nextPool,
    manualStock: nextManualStock,
  });

  const newOrder: OrderRecord = {
    id: orderId,
    userId: user.uid,
    userEmail: user.email,
    productId: targetProduct.id,
    productTitle: displayTitle,
    category: targetProduct.category,
    orderType: targetProduct.isService ? 'service' : 'account',
    price: unitPrice,
    quantity: 1,
    totalAmount: calc.totalAmount,
    status: targetProduct.isService ? 'processing' : 'completed',
    deliveredData,
    serviceInput,
    createdAt: nowIso,
  };

  const newLog: BalanceLog = {
    id: `LOG_${Date.now()}`,
    userId: user.uid,
    type: 'purchase',
    amount: -calc.totalAmount,
    balanceBefore,
    balanceAfter: calc.newBalance,
    description: `Thanh toán: ${displayTitle}`,
    createdAt: nowIso,
  };

  const orders = readStorage<OrderRecord[]>(LS_ORDERS, []);
  const logs = readStorage<BalanceLog[]>(LS_LOGS, []);

  writeStorage(LS_USERS, users);
  writeStorage(LS_PRODUCTS, products);
  writeStorage(LS_ORDERS, [newOrder, ...orders]);
  writeStorage(LS_LOGS, [newLog, ...logs]);
  notifyRealtimeListeners();

  return newOrder;
}

// ============================================================================
// TOPUPS & USER HISTORY SUBSCRIPTIONS
// ============================================================================

export async function createTopupRequest(input: {
  user: UserProfile;
  method: 'zalo' | 'card';
  amount: number;
  note?: string;
  telco?: string;
  cardSerial?: string;
  cardPin?: string;
}): Promise<TopupRequest> {
  const transferCode = input.method === 'zalo' ? generateTransferMemo(input.user.uid) : undefined;

  if (isFirebaseConfigured && db) {
    const payload = {
      userId: input.user.uid,
      userEmail: input.user.email,
      method: input.method,
      amount: input.amount,
      status: 'pending' as const,
      transferCode: transferCode || null,
      note: input.note || null,
      telco: input.telco || null,
      cardSerial: input.cardSerial || null,
      cardPin: input.cardPin ? `****${input.cardPin.slice(-4)}` : null,
      createdAt: serverTimestamp(),
    };

    try {
      const docRef = await addDoc(collection(db, 'topups'), payload);
      return {
        id: docRef.id,
        userId: input.user.uid,
        userEmail: input.user.email,
        method: input.method,
        amount: input.amount,
        status: 'pending',
        transferCode,
        note: input.note,
        telco: input.telco,
        cardSerial: input.cardSerial,
        cardPin: payload.cardPin || undefined,
        createdAt: new Date().toISOString(),
      };
    } catch (error: unknown) {
      if (isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.CREATE, 'topups');
      }
      throw error;
    }
  }

  const topups = readStorage<TopupRequest[]>(LS_TOPUPS, []);
  const newTopup: TopupRequest = {
    id: `TOP_${Date.now()}`,
    userId: input.user.uid,
    userEmail: input.user.email,
    method: input.method,
    amount: input.amount,
    status: 'pending',
    transferCode,
    note: input.note,
    telco: input.telco,
    cardSerial: input.cardSerial,
    cardPin: input.cardPin ? `****${input.cardPin.slice(-4)}` : undefined,
    createdAt: new Date().toISOString(),
  };

  writeStorage(LS_TOPUPS, [newTopup, ...topups]);
  notifyRealtimeListeners();
  return newTopup;
}

export function subscribeUserHistory(
  uid: string,
  callbacks: {
    onOrders: (orders: OrderRecord[]) => void;
    onLogs: (logs: BalanceLog[]) => void;
    onTopups: (topups: TopupRequest[]) => void;
  },
): () => void {
  if (isFirebaseConfigured && db) {
    if (!auth?.currentUser) {
      callbacks.onOrders([]);
      callbacks.onLogs([]);
      callbacks.onTopups([]);
      return () => {};
    }

    const ordersQ = query(
      collection(db, 'orders'),
      where('userId', '==', uid),
      limit(50),
    );
    const logsQ = query(
      collection(db, 'balance_logs'),
      where('userId', '==', uid),
      limit(50),
    );
    const topupsQ = query(
      collection(db, 'topups'),
      where('userId', '==', uid),
      limit(50),
    );

    const unsubOrders = onSnapshot(
      ordersQ,
      (snap) => {
        const items: OrderRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId),
            userEmail: data.userEmail ? String(data.userEmail) : undefined,
            productId: String(data.productId),
            productTitle: String(data.productTitle),
            category: data.category,
            orderType: data.orderType === 'service' ? 'service' : 'account',
            price: Number(data.price ?? 0),
            quantity: Number(data.quantity ?? 1),
            totalAmount: Number(data.totalAmount ?? 0),
            status: data.status === 'processing' ? 'processing' : 'completed',
            deliveredData: String(data.deliveredData || ''),
            serviceInput: data.serviceInput ? String(data.serviceInput) : undefined,
            createdAt: toIsoString(data.createdAt),
          };
        });
        items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        callbacks.onOrders(items);
      },
      (error) => {
        if (isPermissionDeniedError(error)) {
          handleFirestoreError(error, OperationType.LIST, 'orders');
        }
      },
    );

    const unsubLogs = onSnapshot(
      logsQ,
      (snap) => {
        const items: BalanceLog[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId),
            type: data.type,
            amount: Number(data.amount ?? 0),
            balanceBefore: Number(data.balanceBefore ?? 0),
            balanceAfter: Number(data.balanceAfter ?? 0),
            description: String(data.description || ''),
            createdAt: toIsoString(data.createdAt),
          };
        });
        items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        callbacks.onLogs(items);
      },
      (error) => {
        if (isPermissionDeniedError(error)) {
          handleFirestoreError(error, OperationType.LIST, 'balance_logs');
        }
      },
    );

    const unsubTopups = onSnapshot(
      topupsQ,
      (snap) => {
        const items: TopupRequest[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId),
            userEmail: data.userEmail ? String(data.userEmail) : undefined,
            method: data.method === 'card' ? 'card' : 'zalo',
            amount: Number(data.amount ?? 0),
            status: data.status || 'pending',
            transferCode: data.transferCode ? String(data.transferCode) : undefined,
            note: data.note ? String(data.note) : undefined,
            telco: data.telco ? String(data.telco) : undefined,
            cardSerial: data.cardSerial ? String(data.cardSerial) : undefined,
            cardPin: data.cardPin ? String(data.cardPin) : undefined,
            createdAt: toIsoString(data.createdAt),
          };
        });
        items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        callbacks.onTopups(items);
      },
      (error) => {
        if (isPermissionDeniedError(error)) {
          handleFirestoreError(error, OperationType.LIST, 'topups');
        }
      },
    );

    return () => {
      unsubOrders();
      unsubLogs();
      unsubTopups();
    };
  }

  const emit = () => {
    const orders = readStorage<OrderRecord[]>(LS_ORDERS, []).filter((o) => o.userId === uid);
    const logs = readStorage<BalanceLog[]>(LS_LOGS, []).filter((l) => l.userId === uid);
    const topups = readStorage<TopupRequest[]>(LS_TOPUPS, []).filter((t) => t.userId === uid);
    callbacks.onOrders(orders);
    callbacks.onLogs(logs);
    callbacks.onTopups(topups);
  };

  emit();
  localListeners.add(emit);
  return () => {
    localListeners.delete(emit);
  };
}

// ============================================================================
// DEV ADMIN OPERATIONS (REALTIME INVENTORY, USER CREDENTIALS, BALANCE, BANS)
// ============================================================================

export function subscribeAllUsers(onUsers: (users: UserProfile[]) => void): () => void {
  if (isFirebaseConfigured && db) {
    if (!auth?.currentUser) {
      onUsers([]);
      return () => {};
    }
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(100));
    return onSnapshot(
      q,
      (snap) => {
        onUsers(snap.docs.map((d) => normalizeUserDoc(d.id, d.data() as Record<string, unknown>)));
      },
      (error) => {
        if (isPermissionDeniedError(error)) {
          handleFirestoreError(error, OperationType.LIST, 'users');
        }
      },
    );
  }

  const emit = () => {
    onUsers(ensureLocalDevOwner(readStorage<UserProfile[]>(LS_USERS, [])));
  };
  emit();
  localListeners.add(emit);
  return () => {
    localListeners.delete(emit);
  };
}

export function subscribeAllTopups(onTopups: (topups: TopupRequest[]) => void): () => void {
  if (isFirebaseConfigured && db) {
    if (!auth?.currentUser) {
      onTopups([]);
      return () => {};
    }
    const q = query(collection(db, 'topups'), orderBy('createdAt', 'desc'), limit(100));
    return onSnapshot(
      q,
      (snap) => {
        onTopups(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: String(data.userId),
              userEmail: data.userEmail ? String(data.userEmail) : undefined,
              method: data.method === 'card' ? 'card' : 'zalo',
              amount: Number(data.amount ?? 0),
              status: data.status || 'pending',
              transferCode: data.transferCode ? String(data.transferCode) : undefined,
              note: data.note ? String(data.note) : undefined,
              telco: data.telco ? String(data.telco) : undefined,
              cardSerial: data.cardSerial ? String(data.cardSerial) : undefined,
              cardPin: data.cardPin ? String(data.cardPin) : undefined,
              createdAt: toIsoString(data.createdAt),
            };
          }),
        );
      },
      (error) => {
        if (isPermissionDeniedError(error)) {
          handleFirestoreError(error, OperationType.LIST, 'topups');
        }
      },
    );
  }

  const emit = () => {
    onTopups(readStorage<TopupRequest[]>(LS_TOPUPS, []));
  };
  emit();
  localListeners.add(emit);
  return () => {
    localListeners.delete(emit);
  };
}

export function subscribeAllOrders(onOrders: (orders: OrderRecord[]) => void): () => void {
  if (isFirebaseConfigured && db) {
    if (!auth?.currentUser) {
      onOrders([]);
      return () => {};
    }
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100));
    return onSnapshot(
      q,
      (snap) => {
        onOrders(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: String(data.userId),
              userEmail: data.userEmail ? String(data.userEmail) : undefined,
              productId: String(data.productId),
              productTitle: String(data.productTitle),
              category: data.category,
              orderType: data.orderType === 'service' ? 'service' : 'account',
              price: Number(data.price ?? 0),
              quantity: Number(data.quantity ?? 1),
              totalAmount: Number(data.totalAmount ?? 0),
              status: data.status === 'processing' ? 'processing' : 'completed',
              deliveredData: String(data.deliveredData || ''),
              serviceInput: data.serviceInput ? String(data.serviceInput) : undefined,
              createdAt: toIsoString(data.createdAt),
            };
          }),
        );
      },
      (error) => {
        if (isPermissionDeniedError(error)) {
          handleFirestoreError(error, OperationType.LIST, 'orders');
        }
      },
    );
  }

  const emit = () => {
    onOrders(readStorage<OrderRecord[]>(LS_ORDERS, []));
  };
  emit();
  localListeners.add(emit);
  return () => {
    localListeners.delete(emit);
  };
}

export async function adminUpsertProduct(product: ProductItem): Promise<void> {
  const normalized = normalizeProduct(product);

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'products', normalized.id), normalized);
      setLocalSeedFlag(LS_FB_PRODUCTS_SEEDED);
      const deletedIds = readStorage<string[]>(LS_FB_DELETED_IDS, []);
      if (deletedIds.includes(normalized.id)) {
        writeStorage(
          LS_FB_DELETED_IDS,
          deletedIds.filter((id) => id !== normalized.id),
        );
      }
      try {
        await setDoc(doc(db, 'app_meta', 'catalog'), { seeded: true }, { merge: true });
      } catch {
        // Ignore if rules block meta doc
      }
      return;
    } catch (error: unknown) {
      if (isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.WRITE, `products/${normalized.id}`);
      }
      throw error;
    }
  }

  setLocalSeedFlag(LS_PRODUCTS_SEEDED);
  const products = ensureLocalProducts();
  const idx = products.findIndex((p) => p.id === normalized.id);
  if (idx >= 0) {
    products[idx] = normalized;
  } else {
    products.unshift(normalized);
  }
  writeStorage(LS_PRODUCTS, products);
  notifyRealtimeListeners();
}

export async function adminDeleteProduct(productId: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    try {
      const deletedIds = readStorage<string[]>(LS_FB_DELETED_IDS, []);
      if (!deletedIds.includes(productId)) {
        writeStorage(LS_FB_DELETED_IDS, [...deletedIds, productId]);
      }
      setLocalSeedFlag(LS_FB_PRODUCTS_SEEDED);
      try {
        await setDoc(doc(db, 'app_meta', 'catalog'), { seeded: true }, { merge: true });
      } catch {
        // Ignore if rules block meta doc
      }
      await deleteDoc(doc(db, 'products', productId));
      return;
    } catch (error: unknown) {
      if (isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
      }
      throw error;
    }
  }

  setLocalSeedFlag(LS_PRODUCTS_SEEDED);
  const products = ensureLocalProducts().filter((p) => p.id !== productId);
  writeStorage(LS_PRODUCTS, products);
  notifyRealtimeListeners();
}

export async function adminAdjustUserBalance(input: {
  uid: string;
  deltaAmount: number;
  reason?: string;
}): Promise<void> {
  const delta = Math.round(input.deltaAmount);
  if (!Number.isFinite(delta) || delta === 0) {
    throw new Error('Số tiền điều chỉnh phải khác 0.');
  }

  if (isFirebaseConfigured && db) {
    const userRef = doc(db, 'users', input.uid);
    const logRef = doc(collection(db, 'balance_logs'));

    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(userRef);
        if (!snap.exists()) {
          if (input.uid === DEV_OWNER_UID) {
            const after = Math.max(0, delta);
            tx.set(userRef, {
              uid: DEV_OWNER_UID,
              email: 'dev@helixshop.vn',
              displayName: 'Dev (Bản thân)',
              balance: after,
              role: 'admin',
              banStatus: 'active',
              banUntil: null,
              createdAt: serverTimestamp(),
            });
            tx.set(logRef, {
              userId: input.uid,
              type: 'admin_adjust',
              amount: after,
              balanceBefore: 0,
              balanceAfter: after,
              description:
                input.reason?.trim() ||
                (delta > 0 ? 'Quản trị viên cộng tiền' : 'Quản trị viên trừ tiền'),
              createdAt: serverTimestamp(),
            });
            return;
          }
          throw new Error('Không tìm thấy tài khoản người dùng.');
        }
        const before = Number(snap.data().balance ?? 0);
        const after = Math.max(0, before + delta);
        tx.update(userRef, { balance: after });
        tx.set(logRef, {
          userId: input.uid,
          type: 'admin_adjust',
          amount: after - before,
          balanceBefore: before,
          balanceAfter: after,
          description:
            input.reason?.trim() ||
            (delta > 0 ? 'Quản trị viên cộng tiền' : 'Quản trị viên trừ tiền'),
          createdAt: serverTimestamp(),
        });
      });
      return;
    } catch (error: unknown) {
      if (isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${input.uid}`);
      }
      throw error;
    }
  }

  const users = ensureLocalDevOwner(readStorage<UserProfile[]>(LS_USERS, []));
  const idx = users.findIndex((u) => u.uid === input.uid);
  if (idx === -1) {
    throw new Error('Không tìm thấy tài khoản người dùng.');
  }

  const before = users[idx].balance;
  const after = Math.max(0, before + delta);
  users[idx] = { ...users[idx], balance: after };

  const newLog: BalanceLog = {
    id: `LOG_${Date.now()}`,
    userId: input.uid,
    type: 'admin_adjust',
    amount: after - before,
    balanceBefore: before,
    balanceAfter: after,
    description:
      input.reason?.trim() ||
      (delta > 0 ? 'Quản trị viên cộng tiền' : 'Quản trị viên trừ tiền'),
    createdAt: new Date().toISOString(),
  };

  const logs = readStorage<BalanceLog[]>(LS_LOGS, []);
  writeStorage(LS_USERS, users);
  writeStorage(LS_LOGS, [newLog, ...logs]);
  notifyRealtimeListeners();
}

export async function adminSetUserBan(input: {
  uid: string;
  banStatus: UserBanStatus;
  reason?: string;
}): Promise<void> {
  const banUntil =
    input.banStatus === 'temp_1d'
      ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      : null;

  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'users', input.uid), {
        banStatus: input.banStatus,
        banUntil,
        banReason: input.reason?.trim() || '',
      });
      return;
    } catch (error: unknown) {
      if (isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${input.uid}`);
      }
      throw error;
    }
  }

  const users = readStorage<UserProfile[]>(LS_USERS, []);
  const idx = users.findIndex((u) => u.uid === input.uid);
  if (idx === -1) {
    throw new Error('Không tìm thấy tài khoản người dùng.');
  }

  users[idx] = {
    ...users[idx],
    banStatus: input.banStatus,
    banUntil,
    banReason: input.reason?.trim() || undefined,
  };

  writeStorage(LS_USERS, users);
  notifyRealtimeListeners();
}

export async function adminHandleTopup(input: {
  topupId: string;
  action: 'approved' | 'rejected';
}): Promise<void> {
  if (isFirebaseConfigured && db) {
    const topupRef = doc(db, 'topups', input.topupId);
    try {
      await runTransaction(db, async (tx) => {
        const topSnap = await tx.get(topupRef);
        if (!topSnap.exists()) throw new Error('Không tìm thấy yêu cầu nạp tiền.');
        const topData = topSnap.data();
        if (topData.status !== 'pending') return;

        tx.update(topupRef, { status: input.action });

        if (input.action === 'approved') {
          const userRef = doc(db!, 'users', String(topData.userId));
          const userSnap = await tx.get(userRef);
          if (userSnap.exists()) {
            const before = Number(userSnap.data().balance ?? 0);
            const amt = Number(topData.amount ?? 0);
            const after = before + amt;
            tx.update(userRef, { balance: after });
            tx.set(doc(collection(db!, 'balance_logs')), {
              userId: String(topData.userId),
              type: 'topup',
              amount: amt,
              balanceBefore: before,
              balanceAfter: after,
              description:
                topData.method === 'zalo'
                  ? `Duyệt nạp qua Zalo (${topData.transferCode || ''})`
                  : `Duyệt nạp thẻ cào ${topData.telco || ''}`,
              createdAt: serverTimestamp(),
            });
          }
        }
      });
      return;
    } catch (error: unknown) {
      if (isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.UPDATE, `topups/${input.topupId}`);
      }
      throw error;
    }
  }

  const topups = readStorage<TopupRequest[]>(LS_TOPUPS, []);
  const idx = topups.findIndex((t) => t.id === input.topupId);
  if (idx === -1 || topups[idx].status !== 'pending') return;

  const target = topups[idx];
  topups[idx] = { ...target, status: input.action };

  if (input.action === 'approved') {
    const users = readStorage<UserProfile[]>(LS_USERS, []);
    const uIdx = users.findIndex((u) => u.uid === target.userId);
    if (uIdx !== -1) {
      const before = users[uIdx].balance;
      const after = before + target.amount;
      users[uIdx] = { ...users[uIdx], balance: after };

      const newLog: BalanceLog = {
        id: `LOG_${Date.now()}`,
        userId: target.userId,
        type: 'topup',
        amount: target.amount,
        balanceBefore: before,
        balanceAfter: after,
        description:
          target.method === 'zalo'
            ? `Duyệt nạp qua Zalo (${target.transferCode || 'Zalo'})`
            : `Duyệt nạp thẻ cào ${target.telco || ''}`,
        createdAt: new Date().toISOString(),
      };
      const logs = readStorage<BalanceLog[]>(LS_LOGS, []);
      writeStorage(LS_USERS, users);
      writeStorage(LS_LOGS, [newLog, ...logs]);
    }
  }

  writeStorage(LS_TOPUPS, topups);
  notifyRealtimeListeners();
}
