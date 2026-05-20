import {
  addItemToWishlist,
  removeAllItemsFromWishlist,
  setWishlistItems,
} from "@/redux/features/wishlist-slice";
import { AppDispatch } from "@/redux/store";
import {
  addWishlistItem,
  clearWishlist,
  getMyWishlist,
  removeWishlistItem,
  WishlistApiResponse,
} from "@/services/wishlist.api";

const FALLBACK_IMAGE =
  "https://res.cloudinary.com/dzdabf1q3/image/upload/v1778478087/product-placeholder_mumbvr.webp";

const CLOUDINARY_BASE = "https://res.cloudinary.com/dzdabf1q3/";

const getImageUrl = (raw?: string | null): string => {
  if (!raw) {
    return FALLBACK_IMAGE;
  }

  if (raw.startsWith("http")) {
    return raw;
  }

  return `${CLOUDINARY_BASE}${raw}`;
};

const toNumber = (value: string | number | undefined) => {
  if (typeof value === "number") {
    return value;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const mapWishlist = (wishlist: WishlistApiResponse) => {
  return wishlist.items
    .filter((item) => item.active)
    .map((item) => {
      const sellingPrice = toNumber(item.product_selling_price);
      return {
        id: item.product,
        apiItemId: item.id,
        title: item.product_name,
        price: sellingPrice,
        discountedPrice: sellingPrice,
        quantity: 1,
        stockQuantity: item.stock_quantity,
        status: "available",
        imgs: {
          thumbnails: [getImageUrl(item.product_image)],
          previews: [getImageUrl(item.product_image)],
        },
      };
    });
};

const setStateFromWishlist = (
  dispatch: AppDispatch,
  wishlist: WishlistApiResponse
) => {
  dispatch(setWishlistItems(mapWishlist(wishlist)));
};

export const syncWishlistFromApi = async (dispatch: AppDispatch) => {
  try {
    const wishlist = await getMyWishlist();
    setStateFromWishlist(dispatch, wishlist);
  } catch {
    // Keep existing local state when user is not authenticated or API is unreachable.
  }
};

export const addProductToWishlistApi = async (
  dispatch: AppDispatch,
  productId: number,
  fallbackItem?: {
    id: number;
    stockQuantity?: number;
    title: string;
    price: number;
    discountedPrice: number;
    quantity: number;
    status?: string;
    imgs?: {
      thumbnails: string[];
      previews: string[];
    };
  }
) => {
  try {
    const wishlist = await addWishlistItem(productId);
    setStateFromWishlist(dispatch, wishlist);
  } catch {
    if (fallbackItem) {
      dispatch(addItemToWishlist(fallbackItem));
    }
  }
};

export const removeWishlistItemApi = async (
  dispatch: AppDispatch,
  itemId: number
) => {
  try {
    const wishlist = await removeWishlistItem(itemId);
    setStateFromWishlist(dispatch, wishlist);
  } catch {
    // Ignore API errors to avoid UI crash.
  }
};

export const clearWishlistApi = async (dispatch: AppDispatch) => {
  try {
    const wishlist = await clearWishlist();
    setStateFromWishlist(dispatch, wishlist);
  } catch {
    dispatch(removeAllItemsFromWishlist());
  }
};
