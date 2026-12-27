export interface PostUploadCameraState {
  remaining: number;
  shouldStayOpen: boolean;
  shouldResetFilter: boolean;
}

export function resolvePostUploadCameraState(
  nextUsed: number,
  nextLimit: number
): PostUploadCameraState {
  const remaining = Math.max(0, nextLimit - nextUsed);
  return {
    remaining,
    shouldStayOpen: remaining >= 1,
    shouldResetFilter: remaining <= 0,
  };
}
