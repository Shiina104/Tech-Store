"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useDispatch } from "react-redux";
import Breadcrumb from "../Common/Breadcrumb";
import Newsletter from "../Common/Newsletter";
import RecentlyViewdItems from "./RecentlyViewd";
import { getProductById } from "@/services/product.api";
import type { Product } from "@/types/product";
import { AppDispatch } from "@/redux/store";
import { addProductToCartApi } from "@/services/cart.sync";

const CLOUDINARY_BASE = "https://res.cloudinary.com/dzdabf1q3/";
const FALLBACK_IMAGE = `${CLOUDINARY_BASE}image/upload/v1778478087/product-placeholder_mumbvr.webp`;

const getImageUrl = (raw?: string) => {
  if (!raw) {
    return FALLBACK_IMAGE;
  }

  if (raw.startsWith("http")) {
    return raw;
  }

  return `${CLOUDINARY_BASE}${raw}`;
};

const ShopDetails = () => {
  const dispatch = useDispatch<AppDispatch>();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [product, setProduct] = useState<Product | null>(null);
  const [previewImg, setPreviewImg] = useState(0);
  const [cartQty, setCartQty] = useState(1);
  const [isAdding, setIsAdding] = useState(false);

  const productId = useMemo(() => {
    const raw = Number.parseInt(searchParams.get("id") ?? "1", 10);
    return Number.isFinite(raw) && raw > 0 ? raw : 1;
  }, [searchParams]);

  useEffect(() => {
    const loadProduct = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getProductById(productId);
        setProduct(data);
        setPreviewImg(0);
      } catch {
        setProduct(null);
        setError("Không tải được chi tiết sản phẩm.");
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [productId]);

  const images = useMemo(() => {
    if (!product?.images?.length) {
      return [FALLBACK_IMAGE];
    }

    return product.images
      .filter((img) => img.active !== false)
      .map((img) => getImageUrl(img.image));
  }, [product]);

  const stockQuantity = useMemo(() => {
    if (!product?.stock_info?.length) {
      return 0;
    }

    return product.stock_info
      .filter((stock) => stock.active !== false)
      .reduce((sum, stock) => sum + stock.quantity, 0);
  }, [product]);

  const handleAddToCart = async () => {
    if (!product || stockQuantity <= 0 || isAdding) {
      return;
    }

    const safeQty = Math.max(1, Math.min(cartQty, stockQuantity));
    const sellingPrice = Number(product.selling_price || 0);
    const firstImage = images[0] || FALLBACK_IMAGE;

    setIsAdding(true);
    try {
      await addProductToCartApi(dispatch, product.id, safeQty, {
        id: product.id,
        title: product.name,
        price: sellingPrice,
        discountedPrice: sellingPrice,
        quantity: safeQty,
        imgs: {
          thumbnails: [firstImage],
          previews: [firstImage],
        },
      });
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <>
      <Breadcrumb title={"Shop Details"} pages={["shop details"]} />

      <section className="overflow-hidden relative pb-20 pt-5 lg:pt-20 xl:pt-28">
        <div className="max-w-[1170px] w-full mx-auto px-4 sm:px-8 xl:px-0">
          {loading ? (
            <p>Đang tải sản phẩm...</p>
          ) : error ? (
            <p className="text-red">{error}</p>
          ) : !product ? (
            <p>Không tìm thấy sản phẩm.</p>
          ) : (
            <div className="flex flex-col lg:flex-row gap-8">
              <div className="lg:max-w-[570px] w-full">
                <div className="rounded-lg shadow-1 bg-gray-2 p-6 flex items-center justify-center min-h-[420px]">
                  <Image
                    src={images[Math.min(previewImg, images.length - 1)]}
                    alt={product.name}
                    width={420}
                    height={420}
                  />
                </div>

                <div className="flex flex-wrap gap-3 mt-5">
                  {images.map((img, idx) => (
                    <button
                      key={`${img}-${idx}`}
                      onClick={() => setPreviewImg(idx)}
                      className={`rounded-md border-2 ${idx === previewImg ? "border-blue" : "border-transparent"}`}
                    >
                      <Image src={img} alt={`thumb-${idx + 1}`} width={70} height={70} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1">
                <h1 className="font-semibold text-2xl text-dark mb-3">{product.name}</h1>

                <div className="flex items-center gap-3 mb-4">
                  <span className="font-medium text-dark">Bảo hành: {product.warranty_period} tháng</span>
                  <span className={`font-medium ${stockQuantity > 0 ? "text-green" : "text-red"}`}>
                    {stockQuantity > 0 ? "Còn hàng" : "Hết hàng"}
                  </span>
                </div>

                <p className="text-dark-4 mb-4 whitespace-pre-line">{product.description || "Không có mô tả"}</p>

                <div className="mb-6">
                  <span className="text-sm text-dark-4">Giá bán:</span>
                  <p className="font-semibold text-2xl text-dark">
                    {Number(product.selling_price || 0).toLocaleString("vi-VN")} VND
                  </p>
                </div>

                <div className="rounded-lg border border-gray-3 p-4 bg-white">
                  <h2 className="font-medium text-dark mb-2">Tổng tồn kho</h2>
                  <p className="text-dark">{stockQuantity}</p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <div className="flex items-center rounded-md border border-gray-3">
                    <button
                      aria-label="Giảm số lượng"
                      className="flex items-center justify-center w-10 h-10 text-dark hover:text-blue"
                      onClick={() => setCartQty((prev) => Math.max(1, prev - 1))}
                    >
                      -
                    </button>

                    <span className="w-12 text-center text-dark border-x border-gray-3">{cartQty}</span>

                    <button
                      aria-label="Tăng số lượng"
                      className="flex items-center justify-center w-10 h-10 text-dark hover:text-blue"
                      onClick={() => setCartQty((prev) => Math.min(stockQuantity || 1, prev + 1))}
                    >
                      +
                    </button>
                  </div>

                  <button
                    onClick={handleAddToCart}
                    disabled={stockQuantity <= 0 || isAdding}
                    className="inline-flex font-medium text-white bg-blue py-3 px-7 rounded-md ease-out duration-200 hover:bg-blue-dark disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isAdding ? "Đang thêm..." : "Add to cart"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {!loading && product && (
        <section className="overflow-hidden bg-gray-2 py-14">
          <div className="max-w-[1170px] w-full mx-auto px-4 sm:px-8 xl:px-0">
            <div className="bg-white rounded-[10px] shadow-1 p-4 sm:p-6">
              <h2 className="font-medium text-2xl text-dark mb-5">Thông số chi tiết</h2>

              {product.details && product.details.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-gray-3">
                        <th className="text-left py-3 pr-4 font-medium text-dark">Thuộc tính</th>
                        <th className="text-left py-3 font-medium text-dark">Giá trị</th>
                      </tr>
                    </thead>
                    <tbody>
                      {product.details
                        .filter((d) => d.active !== false)
                        .map((detail) => (
                          <tr key={detail.id} className="border-b border-gray-3 last:border-b-0">
                            <td className="py-3 pr-4 text-dark">{detail.name}</td>
                            <td className="py-3 text-dark whitespace-pre-line">{detail.description}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>Không có thông số chi tiết.</p>
              )}
            </div>
          </div>
        </section>
      )}

      <RecentlyViewdItems />
      <Newsletter />
    </>
  );
};

export default ShopDetails;
