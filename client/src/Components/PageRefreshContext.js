import { createContext, useContext } from "react";

export const PageRefreshContext = createContext(0);

export function usePageRefresh() {
  return useContext(PageRefreshContext);
}
