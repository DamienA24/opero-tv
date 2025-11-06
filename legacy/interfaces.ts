// Formation Interface
export interface IFormation {
  uuid?: string;
  title: string;
  type?: string;
  category?: string;
  authorsList?: string;
  thumbnail?: string;
  state?: string;
  price?: number;
  userRelations?: IUserRelation[];
}
export interface IUserRelation {
  uuid?: string;
  role?: string;
  user?: User;
}
// API Response Interface
export interface ResponseInterface {
  payload: {
    error: boolean;
    data: any;
    member?: any[];
    totalItems?: number;
  };
}
// Redux Dispatch type
type AppDispatch = any; // Simplifié pour le test
