import { createSlice } from "@reduxjs/toolkit";
import { Product } from "@/types/product";

type InitialState = {
  value: Product;
};

const initialState = {
  value: {
    id: 0,
    name: "",
    category: 0,
    warranty_period: 12,
    description: "",
    price: "0",
    selling_price: "0",
    active: true,
    images: [],
    details: [],
    stock_info: [],
    created_at: "",
    updated_at: "",
  },
} as InitialState;

export const productDetails = createSlice({
  name: "productDetails",
  initialState,
  reducers: {
    updateproductDetails: (_, action) => {
      return {
        value: {
          ...action.payload,
        },
      };
    },
  },
});

export const { updateproductDetails } = productDetails.actions;
export default productDetails.reducer;
