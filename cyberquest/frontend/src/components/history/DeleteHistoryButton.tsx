import { useState } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { useTranslation } from "../../hooks/useTranslation";
import { deleteHistory } from "../../services/scanService";

interface DeleteHistoryButtonProps {
  onDeleted: () => void;
}

/** NFR-02: one click opens the confirmation; the history is deleted only after "Delete". */
export function DeleteHistoryButton({ onDeleted }: DeleteHistoryButtonProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleDelete() {
    setIsDeleting(true);
    setFailed(false);
    try {
      await deleteHistory();
      setOpen(false);
      onDeleted();
    } catch {
      setFailed(true);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setFailed(false);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Trash2 aria-hidden="true" />
          {t("history.delete.button")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("history.delete.title")}</DialogTitle>
          <DialogDescription>{t("history.delete.body")}</DialogDescription>
        </DialogHeader>
        {failed ? (
          <p role="alert" className="text-base text-red-300">
            {t("history.delete.error")}
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={isDeleting}>
              {t("history.delete.cancel")}
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            onClick={() => void handleDelete()}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 aria-hidden="true" />
            )}
            {t("history.delete.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
