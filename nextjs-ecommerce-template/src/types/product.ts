export type Product = {
  id: number;
  name: string;
  category: number;
  warranty_period: number;
  description: string;
  price: string;
  selling_price: string;
  active: boolean;
  images?: {
    id: number;
    image: string;
    active: boolean;
  }[];
  details?: {
    id: number;
    name: string;
    description: string;
    active: boolean;
  }[];
  stock_info?: {
    id: number;
    product: number;
    product_name: string;
    branch: number;
    branch_name: string;
    quantity: number;
    active: boolean;
  }[];
  created_at: string;
  updated_at: string;
};
