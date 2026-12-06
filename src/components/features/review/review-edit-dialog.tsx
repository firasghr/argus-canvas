import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { I18nKey } from "#/i18n/declaration";
import { reviewCopy } from "#/api/review/review-copy";
import { BrandButton } from "#/components/features/settings/brand-button";
import { ModalBackdrop } from "#/components/shared/modals/modal-backdrop";
import {
  ModalBody,
  MODAL_MAX_WIDTH_VIEWPORT,
} from "#/components/shared/modals/modal-body";
import { cn } from "#/utils/utils";

export function ReviewEditDialog({
  title,
  testId,
  busy = false,
  dirty = false,
  onClose,
  children,
}: {
  title: string;
  testId?: string;
  busy?: boolean;
  dirty?: boolean;
  onClose: () => void;
  children: (requestClose: () => void) => ReactNode;
}) {
  const { t } = useTranslation("openhands");
  const [discard, setDiscard] = useState(false);
  const confirmCancel = useRef<HTMLButtonElement>(null);
  const editorFocus = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (discard) confirmCancel.current?.focus();
    else editorFocus.current?.focus();
  }, [discard]);
  const requestClose = () => {
    if (busy) return;
    if (discard) setDiscard(false);
    else if (dirty) {
      editorFocus.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      setDiscard(true);
    } else onClose();
  };
  return (
    <ModalBackdrop
      aria-label={discard ? reviewCopy.unsaved : title}
      onClose={requestClose}
      closeOnEscape={!busy}
      closeOnBackdropClick={false}
    >
      <ModalBody
        width="md"
        testID={testId}
        className={cn(
          MODAL_MAX_WIDTH_VIEWPORT,
          "dialog-content-height items-stretch gap-4 overflow-y-auto",
        )}
      >
        <header className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-contrast">
            {discard ? reviewCopy.unsaved : title}
          </h2>
          <BrandButton
            type="button"
            variant="secondary"
            ariaLabel={reviewCopy.close}
            isDisabled={busy}
            onClick={requestClose}
            className="h-8 min-h-8 px-2"
          >
            <X aria-hidden className="size-4" />
          </BrandButton>
        </header>
        <div hidden={discard}>{children(requestClose)}</div>
        {discard && (
          <div className="flex justify-end gap-2">
            <BrandButton
              ref={confirmCancel}
              type="button"
              variant="secondary"
              onClick={() => setDiscard(false)}
            >
              {t(I18nKey.BUTTON$CANCEL)}
            </BrandButton>
            <BrandButton type="button" variant="danger" onClick={onClose}>
              {reviewCopy.discard}
            </BrandButton>
          </div>
        )}
      </ModalBody>
    </ModalBackdrop>
  );
}
