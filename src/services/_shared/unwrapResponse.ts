/**
 * Shared utility for unwrapping API responses.
 * Backend often wraps responses in { data, statusCode, message } objects.
 */
export const unwrapResponse = <T>(
  responseData: T | { data: T; statusCode: number; message: string }
): T => {
  if (
    responseData &&
    typeof responseData === "object" &&
    "data" in responseData &&
    "statusCode" in responseData
  ) {
    return (responseData as { data: T }).data;
  }
  
  // Otherwise return as is
  return responseData as T;
};
