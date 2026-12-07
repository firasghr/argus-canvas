import { useEffect, useLayoutEffect, useRef } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useNavigationType,
  type LinkProps,
} from "react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { reviewCopy } from "#/api/review/review-copy";
import { BrandButton } from "#/components/features/settings/brand-button";

const offsets = new Map<string, number>();
let maxHistoryIndex = 0;
const historyIndex = () =>
  typeof window === "undefined" ? 0 : (window.history.state?.idx ?? 0);

export function useReviewHistoryShortcuts() {
  const action = useNavigationType();
  const { key } = useLocation();
  const navigate = useNavigate();
  useLayoutEffect(() => {
    maxHistoryIndex =
      action === "PUSH"
        ? historyIndex()
        : Math.max(maxHistoryIndex, historyIndex());
  }, [action, key]);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        !event.metaKey ||
        event.altKey ||
        event.ctrlKey ||
        event.shiftKey
      )
        return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      if (event.key === "[" && historyIndex() > 0) {
        event.preventDefault();
        void navigate(-1);
      }
      if (event.key === "]" && historyIndex() < maxHistoryIndex) {
        event.preventDefault();
        void navigate(1);
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [navigate]);
}

export function ReviewHistoryButtons() {
  const navigate = useNavigate();
  const action = useNavigationType();
  const index = historyIndex();
  return (
    <div className="flex shrink-0 gap-1">
      <BrandButton
        type="button"
        variant="secondary"
        className="h-8 min-h-8 px-2"
        ariaLabel={reviewCopy.back}
        isDisabled={index === 0}
        onClick={() => void navigate(-1)}
      >
        <ArrowLeft aria-hidden className="size-4" />
      </BrandButton>
      <BrandButton
        type="button"
        variant="secondary"
        className="h-8 min-h-8 px-2"
        ariaLabel={reviewCopy.forward}
        isDisabled={action === "PUSH" || index >= maxHistoryIndex}
        onClick={() => void navigate(1)}
      >
        <ArrowRight aria-hidden className="size-4" />
      </BrandButton>
    </div>
  );
}

export function useReviewScroll() {
  const ref = useRef<HTMLDivElement>(null);
  const { key, hash } = useLocation();
  const action = useNavigationType();
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const saved = action === "POP" ? offsets.get(key) : undefined;
    let observer: ResizeObserver | undefined;
    const restore = () => {
      const anchor = hash && document.getElementById(hash.slice(1));
      if (anchor && node.contains(anchor)) {
        anchor.scrollIntoView({ block: "nearest" });
        observer?.disconnect();
      } else if (
        saved !== undefined &&
        node.scrollHeight - node.clientHeight >= saved
      ) {
        node.scrollTop = saved;
        observer?.disconnect();
      }
    };
    if ((saved !== undefined || hash) && node.firstElementChild) {
      observer = new ResizeObserver(restore);
      observer.observe(node.firstElementChild);
      restore();
    }
    return () => {
      observer?.disconnect();
      offsets.delete(key);
      offsets.set(key, node.scrollTop);
      if (offsets.size > 80) offsets.delete(offsets.keys().next().value!);
    };
  }, [action, hash, key]);
  return ref;
}

export function ReviewContextLink({ state, ...props }: LinkProps) {
  const origin = useLocation();
  return <Link {...props} state={{ ...state, reviewReturn: origin.key }} />;
}

export function useReviewContextReturn(fallback: () => void) {
  const { state } = useLocation();
  const navigate = useNavigate();
  return () => {
    if (typeof state?.reviewReturn === "string" && historyIndex() > 0)
      void navigate(-1);
    else fallback();
  };
}
