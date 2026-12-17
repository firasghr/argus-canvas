import React from "react";
import { productCopy as copy } from "#/api/review/review-product-copy";
import { formControlFieldClassName } from "#/utils/form-control-classes";

// Compare two strings locally. This cannot establish the origin of either digest.
export function ReviewDigest({ digest }: { digest: string }) {
  const [text, setText] = React.useState("");
  const value = text.trim().toLowerCase();
  const valid = /^[0-9a-f]{64}$/.test(value);
  const matches = valid && value === digest.toLowerCase();
  return (
    <div className="flex min-w-0 flex-col gap-2 py-1">
      <code className="break-all">{digest}</code>
      <label className="flex flex-col gap-1">
        {copy.compareDigest}
        <input
          className={formControlFieldClassName}
          type="text"
          spellCheck={false}
          autoComplete="off"
          placeholder={copy.digestHint}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      {value && (
        <p role="status" className={matches ? "text-success" : "text-warning"}>
          {!valid
            ? copy.digestInvalid
            : matches
              ? copy.digestMatches
              : copy.digestDoesNotMatch}
        </p>
      )}
    </div>
  );
}
