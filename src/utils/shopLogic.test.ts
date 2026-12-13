import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkUserBanState,
  computeEffectiveStock,
  consumeAccountFromPool,
  executePurchaseCalculation,
  filterDeletedCatalogFallback,
  filterProducts,
  formatVND,
  generateTransferMemo,
  mapFirebaseAuthError,
  parseAccountPoolText,
  parseFruitOptionsText,
  resolveLocalCatalogProducts,
  validateLoginForm,
  validateRegisterForm,
  validateRobloxUsername,
  validateTopupForm,
  verifyDevPassword,
} from './shopLogic';
import type { ProductItem } from '../types/shop';

const SAMPLE_PRODUCTS: ProductItem[] = [
  {
    id: 'bf-vip-1',
    title: 'Acc Blox Fruits Max Level Kitsune + CDK',
    category: 'acc-tu-chon',
    categoryLabel: 'Acc tự chọn',
    game: 'Blox Fruits',
    specs: 'Level 2550 · Trái Kitsune · Song Kiếm Oden',
    price: 350000,
    usesAccountPool: true,
    accountPool: ['TK: bf_kit_01 | MK: Pass1', 'TK: bf_kit_02 | MK: Pass2'],
    manualStock: 0,
    stock: 2,
    image: '/img1.jpg',
    isService: false,
    deliveryNote: 'Giao riêng 1 acc duy nhất',
  },
  {
    id: 'bf-rnd-1',
    title: 'Acc Random Blox Fruits 50K',
    category: 'acc-random',
    categoryLabel: 'Acc random',
    game: 'Blox Fruits',
    specs: 'Ngẫu nhiên Level 1500 - 2550',
    price: 50000,
    usesAccountPool: true,
    accountPool: ['TK: rnd_1 | MK: 123', 'TK: rnd_2 | MK: 456', 'TK: rnd_3 | MK: 789'],
    manualStock: 0,
    stock: 3,
    image: '/img2.jpg',
    isService: false,
    deliveryNote: 'Mỗi acc chỉ bán 1 lần',
  },
  {
    id: 'bf-srv-1',
    title: 'Cày Thuê Up Tộc V4 Full Gear',
    category: 'cay-thue',
    categoryLabel: 'Dịch vụ cày thuê',
    game: 'Blox Fruits',
    specs: 'Cày tay 100%, xong trong 24h',
    price: 120000,
    usesAccountPool: false,
    accountPool: [],
    manualStock: 10,
    stock: 10,
    image: '/img3.jpg',
    isService: true,
    deliveryNote: 'Nhập tài khoản khi đặt',
  },
];

test('verifyDevPassword validates exact Dev password', () => {
  assert.equal(verifyDevPassword('Tom123499'), true);
  assert.equal(verifyDevPassword('tom123499'), false);
  assert.equal(verifyDevPassword('wrong'), false);
});

test('computeEffectiveStock and consumeAccountFromPool enforce 1-1 account inventory', () => {
  assert.equal(computeEffectiveStock(SAMPLE_PRODUCTS[0]), 2);
  assert.equal(computeEffectiveStock(SAMPLE_PRODUCTS[2]), 10);

  const parsed = parseAccountPoolText('  acc1 | pass1 \n\n acc2 | pass2  ');
  assert.deepEqual(parsed, ['acc1 | pass1', 'acc2 | pass2']);

  const first = consumeAccountFromPool(parsed);
  assert.equal(first.ok, true);
  if (first.ok) {
    assert.equal(first.deliveredAccount, 'acc1 | pass1');
    assert.deepEqual(first.remainingPool, ['acc2 | pass2']);
  }

  const empty = consumeAccountFromPool([]);
  assert.equal(empty.ok, false);
});

test('checkUserBanState blocks permanent and active 1-day bans, allows expired bans', () => {
  const perm = checkUserBanState({ banStatus: 'permanent', banReason: 'Dùng hack' });
  assert.equal(perm.isBanned, true);
  assert.match(perm.message || '', /vĩnh viễn/);

  const now = 1_700_000_000_000;
  const activeTemp = checkUserBanState(
    { banStatus: 'temp_1d', banUntil: new Date(now + 3600_000).toISOString() },
    now,
  );
  assert.equal(activeTemp.isBanned, true);
  assert.match(activeTemp.message || '', /tạm khóa 1 ngày/i);

  const expiredTemp = checkUserBanState(
    { banStatus: 'temp_1d', banUntil: new Date(now - 1000).toISOString() },
    now,
  );
  assert.equal(expiredTemp.isBanned, false);
});

test('formatVND, Roblox username, fruit option parser, and validation helpers work', () => {
  assert.equal(formatVND(150000), '150.000 đ');
  assert.ok(validateTopupForm({ method: 'zalo', amount: 5000 }));
  assert.equal(validateTopupForm({ method: 'zalo', amount: 50000 }), null);
  assert.equal(validateRobloxUsername('Luffy_VN2025'), null);
  assert.ok(validateRobloxUsername('ab'));
  assert.ok(validateRobloxUsername('bad name!'));

  const fruits = parseFruitOptionsText('Trái Kitsune Vĩnh Viễn | 420000\nTrái Buddha Vĩnh Viễn | 190000');
  assert.equal(fruits.length, 2);
  assert.equal(fruits[0].name, 'Trái Kitsune Vĩnh Viễn');
  assert.equal(fruits[0].price, 420000);

  assert.ok(
    validateRegisterForm({
      displayName: 'Nam',
      email: 'nam@blox.vn',
      password: '123',
      confirmPassword: '123',
    }),
  );
  assert.equal(
    validateLoginForm({ email: 'nam@blox.vn', password: 'secret' }),
    null,
  );
});

test('executePurchaseCalculation and filterProducts work on Blox Fruits catalog', () => {
  const calc = executePurchaseCalculation({
    balance: 200000,
    stock: 3,
    price: 50000,
    quantity: 1,
  });
  assert.equal(calc.ok, true);
  if (calc.ok) {
    assert.equal(calc.newBalance, 150000);
    assert.equal(calc.newStock, 2);
  }

  const byCat = filterProducts(SAMPLE_PRODUCTS, {
    category: 'acc-random',
    query: '',
    sort: 'featured',
  });
  assert.equal(byCat.length, 1);
  assert.equal(byCat[0].id, 'bf-rnd-1');
  assert.match(mapFirebaseAuthError('auth/email-already-in-use'), /đăng ký/);
  assert.equal(generateTransferMemo('abc-123-xyz'), 'HELIX ABC123');
});

test('resolveLocalCatalogProducts never re-adds deleted accs when catalog becomes empty', () => {
  const firstVisit = resolveLocalCatalogProducts({
    existing: null,
    hasSeededBefore: false,
    initialCatalog: SAMPLE_PRODUCTS,
  });
  assert.equal(firstVisit.shouldPersistSeed, true);
  assert.equal(firstVisit.products.length, SAMPLE_PRODUCTS.length);

  const afterDeleteAll = resolveLocalCatalogProducts({
    existing: [],
    hasSeededBefore: true,
    initialCatalog: SAMPLE_PRODUCTS,
  });
  assert.equal(afterDeleteAll.shouldPersistSeed, false);
  assert.equal(afterDeleteAll.products.length, 0);

  const afterEmptyWithoutFlag = resolveLocalCatalogProducts({
    existing: [],
    hasSeededBefore: false,
    initialCatalog: SAMPLE_PRODUCTS,
  });
  assert.equal(afterEmptyWithoutFlag.shouldPersistSeed, false);
  assert.equal(afterEmptyWithoutFlag.products.length, 0);

  const afterMissingButSeeded = resolveLocalCatalogProducts({
    existing: null,
    hasSeededBefore: true,
    initialCatalog: SAMPLE_PRODUCTS,
  });
  assert.equal(afterMissingButSeeded.shouldPersistSeed, false);
  assert.equal(afterMissingButSeeded.products.length, 0);
});

test('filterDeletedCatalogFallback excludes deleted product IDs', () => {
  const filtered = filterDeletedCatalogFallback(SAMPLE_PRODUCTS, ['bf-vip-1', 'bf-srv-1']);
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'bf-rnd-1');
});

