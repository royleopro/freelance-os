import { useLayoutEffect, useState } from "react";
import { useDocGlobals } from "./doc-globals";

/** Relit des valeurs CSS après chaque changement de thème ou de contexte. */
export function useMeasured<T>(measure: () => T, initial: T): T {
  const { theme, context } = useDocGlobals();
  const [value, setValue] = useState<T>(initial);
  useLayoutEffect(() => {
    setValue(measure());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, context]);
  return value;
}
