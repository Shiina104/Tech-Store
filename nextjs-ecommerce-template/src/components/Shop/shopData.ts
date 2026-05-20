import { Product } from "@/types/product";
import { getProducts, type ProductQueryParams } from "@/services/product.api";

export type ShopProductsResponse = {
	count?: number;
	next?: string | null;
	previous?: string | null;
	results: Product[];
};

export const fetchShopData = async (params?: ProductQueryParams): Promise<ShopProductsResponse> => {
	const data = await getProducts(params);
	return {
		count: typeof data?.count === "number" ? data.count : undefined,
		next: data?.next ?? null,
		previous: data?.previous ?? null,
		results: Array.isArray(data?.results) ? data.results : [],
	};
};

const shopData: Product[] = [];

export default shopData;
