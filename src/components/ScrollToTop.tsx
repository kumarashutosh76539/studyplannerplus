import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/**
 * Resets scroll on forward navigations. On POP (browser/system back), preserves
 * the previous scroll so the experience feels like a native mobile app.
 */
const ScrollToTop = () => {
  const { pathname } = useLocation();
  const navType = useNavigationType();

  useEffect(() => {
    if (navType !== "POP") {
      window.scrollTo({ top: 0, left: 0 });
    }
  }, [pathname, navType]);

  return null;
};

export default ScrollToTop;
