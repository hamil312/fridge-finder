export interface UserRecipe {
  $id: string;
  $createdAt: string;
  $updatedAt: string;
  userId: string;
  name: string;
  image: string;
  ingredients: string[];
  servings: number;
  time: number;
  steps: string[];
  isPublic: boolean;
}

export interface CreateUserRecipeInput {
  userId: string;
  name: string;
  ingredients: string[];
  servings: number;
  time: number;
  steps: string[];
  isPublic: boolean;
}

export interface UpdateUserRecipeInput {
  name?: string;
  ingredients?: string[];
  servings?: number;
  time?: number;
  steps?: string[];
  isPublic?: boolean;
}
