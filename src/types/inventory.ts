/** Persisted inventory model; null quantity means uncounted, not zero. */
export type Category='Bar & materialen'|'Dranken'|'Garneringen'|'Verbruiksartikelen';
export type InventoryRecipeIngredient={inventoryItemId:string;name:string;amount:number;unit:string};
export type Item={id:string;name:string;category:Category;subcategory:string;quantity:number|null;unit:string;packageVolumeMl?:number|null;location:string;notes:string;brand?:string;price?:number|null;supplier?:string;priceCheckedAt?:string;webLink?:string;recipe?:string;recipeIngredients?:InventoryRecipeIngredient[];recipeYield?:{amount:number;unit:string};image?:string;imageUrl?:string;imageRef?:string};
