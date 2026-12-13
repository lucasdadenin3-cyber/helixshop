import { useState } from 'react';
import { Package, Search, ShoppingBag } from 'lucide-react';
import { CATEGORY_OPTIONS } from '../data/catalog';
import type { ProductCategory, ProductItem } from '../types/shop';
import { filterProducts, formatVND, type SortOption } from '../utils/shopLogic';

interface ProductGridProps {
  products: ProductItem[];
  selectedCategory: ProductCategory | 'all';
  onCategoryChange: (cat: ProductCategory | 'all') => void;
  onBuyClick: (product: ProductItem) => void;
}

function ProductCard({
  product,
  onBuyClick,
}: {
  product: ProductItem;
  onBuyClick: (product: ProductItem) => void;
}) {
  const [imgError, setImgError] = useState(false);
  const isOutOfStock = product.stock <= 0;

  return (
    <article
      data-testid={`product-card-${product.id}`}
      className="group flex flex-col bg-[#13161F] border border-white/[0.08] rounded-xl overflow-hidden hover:border-sky-500/40 hover:-translate-y-0.5 transition-all duration-200"
    >
      {/* Product Visual (4:3 uniform aspect) */}
      <div className="aspect-[4/3] w-full bg-[#0E1118] overflow-hidden relative">
        {!imgError ? (
          <img
            src={product.image}
            alt={product.title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-[#171C28] to-[#0E1118] text-center">
            <Package className="w-8 h-8 text-sky-400 mb-2" />
            <span className="text-xs text-slate-300 font-medium">{product.game}</span>
          </div>
        )}
      </div>

      {/* Product Body */}
      <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          {/* Unboxed metadata with typographic separator */}
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="font-medium text-sky-400">{product.game}</span>
            <span aria-hidden="true">·</span>
            <span>{product.categoryLabel}</span>
          </div>

          <h3 className="text-base font-semibold text-white leading-snug line-clamp-2">
            {product.title}
          </h3>

          <p className="text-xs sm:text-sm text-slate-400 line-clamp-2">{product.specs}</p>
        </div>

        <div className="pt-3 border-t border-white/[0.06] space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="font-mono text-lg font-bold text-white tabular-nums">
                {product.fruitOptions && product.fruitOptions.length > 0
                  ? `Từ ${formatVND(Math.min(...product.fruitOptions.map((f) => f.price)))}`
                  : formatVND(product.price)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && !product.fruitOptions?.length && (
                <span className="ml-2 font-mono text-xs text-slate-500 line-through tabular-nums">
                  {formatVND(product.originalPrice)}
                </span>
              )}
            </div>
            <span
              className={`text-xs font-mono tabular-nums ${
                isOutOfStock ? 'text-red-400' : 'text-slate-400'
              }`}
            >
              {isOutOfStock ? 'Hết hàng' : `Kho: ${product.stock}`}
            </span>
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => onBuyClick(product)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>{isOutOfStock ? 'Tạm hết hàng' : 'Mua ngay'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({
  products,
  selectedCategory,
  onCategoryChange,
  onBuyClick,
}: ProductGridProps) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortOption>('featured');

  const visibleProducts = filterProducts(products, {
    category: selectedCategory,
    query,
    sort,
  });

  const activeCategoryMeta = CATEGORY_OPTIONS.find((c) => c.id === selectedCategory);

  return (
    <section id="catalog-section" className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 lg:py-12">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {activeCategoryMeta?.label || 'Danh mục sản phẩm'}
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            {activeCategoryMeta?.description} · Hiển thị {visibleProducts.length} gói sản phẩm
          </p>
        </div>

        {/* Search & Sort */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <label htmlFor="product-search" className="sr-only">
              Tìm kiếm tài khoản hoặc dịch vụ Blox Fruits
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="product-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm Kitsune, Tộc V4, Trái vĩnh viễn..."
              className="w-full sm:w-64 pl-9 pr-3 py-2 text-sm bg-[#13161F] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label htmlFor="product-sort" className="sr-only">
              Sắp xếp sản phẩm
            </label>
            <select
              id="product-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              className="w-full sm:w-auto px-3 py-2 text-sm bg-[#13161F] border border-white/10 rounded-lg text-slate-200 focus:outline-none focus:border-sky-500 cursor-pointer"
            >
              <option value="featured">Sắp xếp: Nổi bật</option>
              <option value="price-asc">Giá: Thấp đến cao</option>
              <option value="price-desc">Giá: Cao đến thấp</option>
              <option value="stock-desc">Kho hàng còn nhiều</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Lọc theo danh mục"
        className="flex items-center gap-2 overflow-x-auto pb-2 mb-8"
      >
        {CATEGORY_OPTIONS.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange(cat.id)}
              className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-sky-600 text-white'
                  : 'bg-[#13161F] text-slate-300 border border-white/[0.08] hover:text-white hover:border-white/20'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Grid */}
      {visibleProducts.length === 0 ? (
        <div className="py-16 px-4 text-center bg-[#13161F] border border-white/[0.08] rounded-xl">
          <p className="text-base font-medium text-white">Không tìm thấy sản phẩm phù hợp</p>
          <p className="text-sm text-slate-400 mt-1">
            Thử đổi từ khóa tìm kiếm hoặc chọn danh mục khác để xem thêm tài khoản.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              onCategoryChange('all');
            }}
            className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-lg transition-colors cursor-pointer"
          >
            Xem tất cả sản phẩm
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleProducts.map((product) => (
            <ProductCard key={product.id} product={product} onBuyClick={onBuyClick} />
          ))}
        </div>
      )}
    </section>
  );
}
