import { configureStore, createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { fetchCategoryItems, fetchItem, type Item, type ItemDetail } from './modules/Home/items.ts';

const appSlice = createSlice({
    name: 'App',
    initialState: { title: 'Allora' },
    reducers: {}
});

type ItemsStatus = 'idle' | 'loading' | 'ready' | 'error';
type ItemStatus = 'idle' | 'loading' | 'ready' | 'missing' | 'error';

export type CatalogState = {
    categoryId: string | null;
    items: Item[];
    itemsStatus: ItemsStatus;
    itemKey: string | null;
    item: ItemDetail | null;
    itemStatus: ItemStatus;
};

const initialCatalog: CatalogState = {
    categoryId: null,
    items: [],
    itemsStatus: 'idle',
    itemKey: null,
    item: null,
    itemStatus: 'idle'
};

export const loadCategoryItems = createAsyncThunk(
    'catalog/loadCategoryItems',
    async (categoryId: string) => ({
        categoryId,
        items: await fetchCategoryItems(categoryId)
    })
);

export const loadItem = createAsyncThunk(
    'catalog/loadItem',
    async ({ categoryId, itemId }: { categoryId: string; itemId: string }) => ({
        categoryId,
        itemId,
        item: await fetchItem(categoryId, itemId)
    })
);

function itemRequestKey(categoryId: string, itemId: string) {
    return `${categoryId}/${itemId}`;
}

const catalogSlice = createSlice({
    name: 'catalog',
    initialState: initialCatalog,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(loadCategoryItems.pending, (state, action) => {
                state.categoryId = action.meta.arg;
                state.items = [];
                state.itemsStatus = 'loading';
            })
            .addCase(loadCategoryItems.fulfilled, (state, action) => {
                if (state.categoryId !== action.payload.categoryId) return;
                state.items = action.payload.items;
                state.itemsStatus = 'ready';
            })
            .addCase(loadCategoryItems.rejected, (state, action) => {
                if (state.categoryId !== action.meta.arg) return;
                state.itemsStatus = 'error';
            })
            .addCase(loadItem.pending, (state, action) => {
                state.itemKey = itemRequestKey(action.meta.arg.categoryId, action.meta.arg.itemId);
                state.item = null;
                state.itemStatus = 'loading';
            })
            .addCase(loadItem.fulfilled, (state, action) => {
                const key = itemRequestKey(action.payload.categoryId, action.payload.itemId);
                if (state.itemKey !== key) return;
                state.item = action.payload.item;
                state.itemStatus = action.payload.item ? 'ready' : 'missing';
            })
            .addCase(loadItem.rejected, (state, action) => {
                const key = itemRequestKey(action.meta.arg.categoryId, action.meta.arg.itemId);
                if (state.itemKey !== key) return;
                state.itemStatus = 'error';
            });
    }
});

export function makeStore(preloadedState?: { app: { title: string }; catalog: CatalogState }) {
    return configureStore({
        reducer: {
            app: appSlice.reducer,
            catalog: catalogSlice.reducer
        },
        preloadedState
    });
}

export type RootState = ReturnType<ReturnType<typeof makeStore>['getState']>;
export type AppDispatch = ReturnType<typeof makeStore>['dispatch'];
