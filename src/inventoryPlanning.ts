import type {Item} from './types/inventory';
import {INVENTORY_STORAGE_KEY} from './repositories/storageKeys';
export {matchItem,unitsPerStockUnit,purchaseLines} from './planning/purchaseLines';
export type {Need,PurchaseLine} from './planning/purchaseLines';
export function inventoryItems():Item[]{try{const raw=localStorage.getItem(INVENTORY_STORAGE_KEY);const value=raw?JSON.parse(raw):[];return Array.isArray(value)?value:[]}catch{return []}}
