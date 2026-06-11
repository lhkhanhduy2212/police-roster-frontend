import { unwrapResponse } from "@/services/_shared/unwrapResponse";

type WrappedResponse<T> = T | { data: T; statusCode: number; message: string };

export const unwrapApiData = <T>(responseData: WrappedResponse<T>): T =>
  unwrapResponse(responseData);
