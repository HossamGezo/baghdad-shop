import { createAsyncThunk, createSlice, isAnyOf } from "@reduxjs/toolkit";
import axios from "axios";
import api from "@utils/api";
import type { CategoriesType, ProductType } from "@/types/types";

const errorMsg = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || "Server Error";
  }
  return error instanceof Error ? error.message : "Something went wrong!";
};

type ProductsState = {
  loading: boolean;
  categoryLoading: Record<string, boolean>;
  laptops: ProductType[];
  mobiles: ProductType[];
  specialOffers: ProductType[];
  appliances: ProductType[];
  cookware: ProductType[];
  clothing: ProductType[];
  shoes: ProductType[];
  dresses: ProductType[];
  handbags: ProductType[];
  supermarket: ProductType[];
  automotive: ProductType[];
  singleProduct: ProductType | null;
  error: string;
  totalPages: number;
  currentPage: number;
  totalCount: number;
  fetchedCategories: Record<string, boolean>;
};

type ProductCategoriesKeys = Exclude<
  keyof ProductsState,
  | "loading"
  | "categoryLoading"
  | "error"
  | "singleProduct"
  | "totalPages"
  | "currentPage"
  | "totalCount"
  | "fetchedCategories"
>;

const initialState: ProductsState = {
  loading: false,
  categoryLoading: {},
  laptops: [],
  mobiles: [],
  specialOffers: [],
  appliances: [],
  cookware: [],
  clothing: [],
  shoes: [],
  dresses: [],
  handbags: [],
  supermarket: [],
  automotive: [],
  singleProduct: null,
  error: "",
  totalPages: 0,
  currentPage: 1,
  totalCount: 0,
  fetchedCategories: {},
};

export const fetchProductsByCategory = createAsyncThunk<
  {
    products: ProductType[];
    totalCount: number;
    totalPages: number;
    currentPage: number;
    category: string;
  },
  CategoriesType | { category: CategoriesType; page?: number; limit?: number },
  { rejectValue: string }
>("products/category", async (arg, { rejectWithValue }) => {
  try {
    const category = typeof arg === "string" ? arg : arg.category;
    const page = typeof arg === "object" ? arg.page || 1 : 1;
    const limit = typeof arg === "object" ? arg.limit || 6 : 100;

    const response = await api.get(`/products?category=${category}&page=${page}&limit=${limit}`);

    return { ...response.data, category };
  } catch (error) {
    return rejectWithValue(errorMsg(error));
  }
});

export const fetchSingleProduct = createAsyncThunk<ProductType, { id: string }, { rejectValue: string }>(
  "products/single-product",
  async ({ id }, { rejectWithValue }) => {
    try {
      const response = await api.get(`/products/${id}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(errorMsg(error));
    }
  },
);

export const addProduct = createAsyncThunk<ProductType, FormData, { rejectValue: string }>(
  "products/add-product",
  async (formData, { rejectWithValue }) => {
    try {
      const response = await api.post(`/products/add-product`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(errorMsg(error));
    }
  },
);

export const updateProduct = createAsyncThunk<ProductType, { id: string; formData: FormData }, { rejectValue: string }>(
  "products/update-product",
  async ({ id, formData }, { rejectWithValue }) => {
    try {
      const response = await api.put(`/products/${id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(errorMsg(error));
    }
  },
);

export const deleteProduct = createAsyncThunk<
  { id: string; category: string },
  { id: string; category: string },
  { rejectValue: string }
>("products/delete-product", async ({ id, category }, { rejectWithValue }) => {
  try {
    await api.delete(`/products/${id}`);
    return { id, category };
  } catch (error) {
    return rejectWithValue(errorMsg(error));
  }
});

const productsSlice = createSlice({
  name: "products",
  initialState,
  reducers: {
    clearSingleProduct: (state) => {
      state.singleProduct = null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchProductsByCategory.fulfilled, (state, action) => {
      state.loading = false;
      const { category, products, totalPages, currentPage, totalCount } = action.payload;
      const key = category as ProductCategoriesKeys;

      state[key] = products;
      state.totalPages = totalPages;
      state.currentPage = currentPage;
      state.totalCount = totalCount;
      state.categoryLoading[category] = false;
      state.fetchedCategories[category] = true;
      state.error = "";
    });

    builder.addCase(fetchSingleProduct.fulfilled, (state, action) => {
      state.loading = false;
      state.singleProduct = action.payload;
      state.error = "";
    });

    builder.addCase(addProduct.fulfilled, (state, action) => {
      state.loading = false;
      const key = action.payload.category as ProductCategoriesKeys;
      if (state[key]) {
        state[key].push(action.payload);
      }
      state.error = "";
    });

    builder.addCase(updateProduct.fulfilled, (state, action) => {
      state.loading = false;
      const key = action.payload.category as ProductCategoriesKeys;
      const updatedProduct = action.payload;
      const index = state[key].findIndex((p) => p._id === updatedProduct._id);
      if (index !== -1) {
        state[key][index] = updatedProduct;
      }
      if (state.singleProduct?._id === updatedProduct._id) {
        state.singleProduct = updatedProduct;
      }
      state.error = "";
    });

    builder.addCase(deleteProduct.fulfilled, (state, action) => {
      state.loading = false;
      const { id, category } = action.payload;
      const key = category as ProductCategoriesKeys;
      state[key] = state[key].filter((product) => product._id !== id);
    });

    builder.addMatcher(isAnyOf(fetchProductsByCategory.pending), (state, action) => {
      const arg = action.meta.arg;
      const category = typeof arg === "string" ? arg : arg.category;
      state.categoryLoading[category] = true;
      state.error = "";
    });

    builder.addMatcher(isAnyOf(fetchProductsByCategory.rejected), (state, action) => {
      const arg = action.meta.arg;
      const category = typeof arg === "string" ? arg : arg.category;
      state.categoryLoading[category] = false;
      state.error = action.payload || "An unexpected error occurred";
    });

    builder.addMatcher(
      isAnyOf(fetchSingleProduct.pending, addProduct.pending, updateProduct.pending, deleteProduct.pending),
      (state) => {
        state.loading = true;
        state.error = "";
      },
    );

    builder.addMatcher(
      isAnyOf(fetchSingleProduct.rejected, addProduct.rejected, updateProduct.rejected, deleteProduct.rejected),
      (state, action) => {
        state.loading = false;
        state.error = action.payload || "An unexpected error occurred";
      },
    );
  },
});

export const { clearSingleProduct } = productsSlice.actions;
export default productsSlice.reducer;
