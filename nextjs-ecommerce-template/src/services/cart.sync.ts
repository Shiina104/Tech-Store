import {
  addItemToCart,
  removeAllItemsFromCart,
  setCartItems,
} from "@/redux/features/cart-slice";
import { AppDispatch } from "@/redux/store";
import {
  addCartItem,
  CartApiResponse,
  clearCart,
  getMyCart,
  removeCartItem,
  updateCartItem,
} from "@/services/cart.api";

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

const mapCart = (cart: CartApiResponse) => {
  return cart.items
    .filter((item) => item.active)
    .map((item) => {
      const sellingPrice = toNumber(item.product_selling_price);
      return {
        id: item.product,
        apiItemId: item.id,
        title: item.product_name,
        price: sellingPrice,
        discountedPrice: sellingPrice,
        quantity: item.quantity,
        stockQuantity: item.stock_quantity,
        imgs: {
          thumbnails: [getImageUrl(item.product_image)],
          previews: [getImageUrl(item.product_image)],
        },
      };
    });
};

const setStateFromCart = (dispatch: AppDispatch, cart: CartApiResponse) => {
  dispatch(setCartItems(mapCart(cart)));
};

export const syncCartFromApi = async (dispatch: AppDispatch) => {
  try {
    const cart = await getMyCart();
    setStateFromCart(dispatch, cart);
  } catch {
    // Keep existing local state when user is not authenticated or API is unreachable.
  }
};

export const addProductToCartApi = async (
  dispatch: AppDispatch,
  productId: number,
  quantity = 1,
  fallbackItem?: {
    id: number;
    title: string;
    price: number;
    discountedPrice: number;
    quantity: number;
    imgs?: {
      thumbnails: string[];
      previews: string[];
    };
  }
) => {
  try {
    const cart = await addCartItem(productId, quantity);
    setStateFromCart(dispatch, cart);
  } catch {
    if (fallbackItem) {
      dispatch(addItemToCart(fallbackItem));
    }
  }
};

export const updateCartItemQuantityApi = async (
  dispatch: AppDispatch,
  itemId: number,
  quantity: number
) => {
  try {
    const cart = await updateCartItem(itemId, quantity);
    setStateFromCart(dispatch, cart);
  } catch {
    // Ignore API errors to avoid UI crash.
  }
};

export const removeCartItemApi = async (dispatch: AppDispatch, itemId: number) => {
  try {
    const cart = await removeCartItem(itemId);
    setStateFromCart(dispatch, cart);
  } catch {
    // Ignore API errors to avoid UI crash.
  }
};

export const clearCartApi = async (dispatch: AppDispatch) => {
  try {
    const cart = await clearCart();
    setStateFromCart(dispatch, cart);
  } catch {
    dispatch(removeAllItemsFromCart());
  }
};
