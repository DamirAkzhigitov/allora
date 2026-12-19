import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import {
    apiBase,
    catalogFetchFn,
    categoryItemsApiSearch,
    type CategoryItemsArg,
    type FiltersResponse,
    type ItemDetail,
    type ItemListResponse
} from './catalog.ts';

export const catalogApi = createApi({
    reducerPath: 'catalogApi',
    baseQuery: fetchBaseQuery({ baseUrl: apiBase(), fetchFn: catalogFetchFn }),
    endpoints: (builder) => ({
        getCategoryItems: builder.query<ItemListResponse, CategoryItemsArg>({
            async queryFn(arg, _api, _extraOptions, fetchWithBQ) {
                const result = await fetchWithBQ(
                    `/api/categories/${encodeURIComponent(arg.categoryId)}/items/?${categoryItemsApiSearch(arg)}`
                );
                if (result.error) {
                    if (result.error.status === 404) {
                        return {
                            data: {
                                items: [],
                                total: 0,
                                limit: arg.limit,
                                offset: arg.offset
                            }
                        };
                    }
                    return { error: result.error };
                }
                return { data: result.data as ItemListResponse };
            }
        }),
        getItem: builder.query<ItemDetail, { categoryId: string; itemId: string }>({
            query: ({ categoryId, itemId }) =>
                `/api/categories/${encodeURIComponent(categoryId)}/items/${encodeURIComponent(itemId)}/`
        }),
        getCategoryFilters: builder.query<FiltersResponse, string>({
            query: (categoryId) => `/api/categories/${encodeURIComponent(categoryId)}/filters/`
        })
    })
});

export const { useGetCategoryItemsQuery, useGetItemQuery, useGetCategoryFiltersQuery } = catalogApi;
