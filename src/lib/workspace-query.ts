import { queryOptions } from "@tanstack/react-query";
import { getWorkspace } from "./workspace.functions";

export const workspaceQueryOptions = queryOptions({
  queryKey: ["lighter-workspace"],
  queryFn: () => getWorkspace(),
  staleTime: 5_000,
});
