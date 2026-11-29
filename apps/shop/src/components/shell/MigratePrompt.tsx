import { useEffect, useState } from "react";
import { btn } from "@/components/account/ui";
import { openImport } from "@/lib/migrate";
import { strings } from "@/lib/strings";

// The url without "?import", so a reload or a skip does not show the prompt again.
function dropImportFlag() {
	const url = new URL(location.href);
	url.searchParams.delete("import");
	history.replaceState(history.state, "", url.pathname + url.search + url.hash);
	return url;
}

export function MigratePrompt() {
	const [open, setOpen] = useState(false);
	const [error, setError] = useState<string | null>(null);
	// The server cannot see the query, so the flag is read after mount.
	useEffect(() => setOpen(new URLSearchParams(location.search).has("import")), []);
	if (!open) return null;

	const skip = () => (dropImportFlag(), setOpen(false));
	const confirm = () => {
		setError(null);
		const started = openImport((ok) => {
			if (!ok) return setError(strings.migrateFailed);
			// A reload makes the app read the moved data.
			location.replace(dropImportFlag().href);
		});
		if (!started) setError(strings.migrateBlocked);
	};

	return (
		<div role="dialog" aria-label={strings.migrateText} className="glass fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-[420px] flex-col gap-3 rounded-panel p-4 shadow-none">
			<p className="m-0 text-[14px] text-fg">{strings.migrateText}</p>
			{error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
			<div className="flex justify-end gap-2">
				<button type="button" className={btn("ghost")} onClick={skip}>{strings.migrateSkip}</button>
				<button type="button" className={btn("primary")} onClick={confirm}>{strings.migrateConfirm}</button>
			</div>
		</div>
	);
}
