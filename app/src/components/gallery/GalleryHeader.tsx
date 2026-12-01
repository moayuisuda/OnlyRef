import React, { useState } from "react";
import { Plus } from "lucide-react";
import { useSnapshot } from "valtio";
import { SortableContext, rectSortingStrategy } from "@dnd-kit/sortable";
import { SortableTag } from "./SortableTag";
import { ConfirmModal } from "../ConfirmModal";
import { globalActions } from "../../store/globalStore";
import { state, actions } from "../../store/galleryStore";
import type { ImageMeta } from "../../store/galleryStore";
import {
  createTag,
  deleteTag as deleteTagService,
  renameTag,
} from "../../service";
import { useT } from "../../i18n/useT";

interface GalleryHeaderProps {
  allTags: string[];
}

export const GalleryHeader: React.FC<GalleryHeaderProps> = ({
  allTags,
}) => {
  const snap = useSnapshot(state, { sync: true });
  const { t } = useT();

  const [pendingDeleteTag, setPendingDeleteTag] = useState<string | null>(null);
  const [creatingTagId, setCreatingTagId] = useState<string | null>(null);

  const handleRenameTag = async (oldTag: string, newTag: string) => {
    try {
      await renameTag(oldTag, newTag);

      const nextImages = state.images.map((img) => {
        if (img.tags && img.tags.includes(oldTag)) {
          const nextTags = img.tags.map((t) => (t === oldTag ? newTag : t));
          const uniqueTags = Array.from(new Set(nextTags));
          return { ...img, tags: uniqueTags };
        }
        return img;
      });
      actions.setImages(nextImages as ImageMeta[]);

      if (state.searchTags.includes(oldTag)) {
        const nextSearchTags = state.searchTags.map((t) =>
          t === oldTag ? newTag : t,
        );
        actions.setSearchTags(nextSearchTags);
      }

      if (state.tagSortOrder && state.tagSortOrder.includes(oldTag)) {
        const nextOrder = state.tagSortOrder.map((t) =>
          t === oldTag ? newTag : t,
        );
        actions.setTagSortOrder(nextOrder);
      }

      globalActions.pushToast({ key: "toast.tagRenamed" }, "success");
      void actions.loadTags();
    } catch (e) {
      console.error(e);
      globalActions.pushToast({ key: "toast.tagRenameFailed" }, "error");
    }
  };

  const handleDeleteTag = async (tag: string) => {
    try {
      await deleteTagService(tag);

      const nextImages = state.images.map((img) => ({
        ...img,
        tags: img.tags.filter((item) => item !== tag),
      }));
      actions.setImages(nextImages as ImageMeta[]);

      if (state.searchTags.includes(tag)) {
        actions.setSearchTags(state.searchTags.filter((item) => item !== tag));
      }

      if (state.tagSortOrder.includes(tag)) {
        actions.setTagSortOrder(
          state.tagSortOrder.filter((item) => item !== tag),
        );
      }

      globalActions.pushToast({ key: "toast.tagDeleted" }, "success");
      void actions.loadTags();
    } catch (e) {
      console.error(e);
      globalActions.pushToast({ key: "toast.tagDeleteFailed" }, "error");
    } finally {
      setPendingDeleteTag(null);
    }
  };

  const handleCreateTag = async (rawTag: string) => {
    const tag = rawTag.trim();
    if (!tag) {
      setCreatingTagId(null);
      return true;
    }
    if (allTags.includes(tag)) {
      setCreatingTagId(null);
      return true;
    }

    try {
      await createTag(tag);
      setCreatingTagId(null);
      if (!state.tagSortOrder.includes(tag)) {
        actions.setTagSortOrder([...state.tagSortOrder, tag]);
      }
      await actions.loadTags();
      return true;
    } catch (e) {
      console.error(e);
      globalActions.pushToast({ key: "toast.createTagFailed" }, "error");
      return false;
    }
  };

  return (
    <>
      <div className="p-3">
        <div className="flex flex-wrap items-center gap-2">
          {allTags.length > 0 && (
            <SortableContext items={allTags} strategy={rectSortingStrategy}>
              <>
                {allTags.map((tag) => (
                  <SortableTag
                    key={tag}
                    tag={tag}
                    onClick={() => {
                      const has = snap.searchTags.includes(tag);
                      const next = has
                        ? snap.searchTags.filter((t) => t !== tag)
                        : [...snap.searchTags, tag];
                      actions.setSearchTags(next);
                    }}
                    onRename={handleRenameTag}
                    onDelete={(nextTag) => setPendingDeleteTag(nextTag)}
                  />
                ))}
              </>
            </SortableContext>
          )}

          {creatingTagId && (
            <SortableTag
              itemId={creatingTagId}
              tag=""
              isDraft={true}
              autoEdit={true}
              onClick={() => {}}
              onCreate={handleCreateTag}
              onCancelDraft={() => setCreatingTagId(null)}
            />
          )}

          <button
            type="button"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-dashed border-white/12 bg-white/[0.03] text-neutral-500 transition-all hover:border-white/24 hover:bg-white/[0.08] hover:text-white disabled:cursor-default disabled:opacity-40"
            title={t("common.add")}
            aria-label={t("common.add")}
            disabled={creatingTagId !== null}
            onClick={() => {
              setCreatingTagId(`draft-tag-${Date.now()}`);
            }}
          >
            <Plus size={12} />
          </button>
        </div>
      </div>

      <ConfirmModal
        isOpen={pendingDeleteTag !== null}
        title={t("tag.deleteConfirmTitle")}
        message={t("tag.deleteConfirmMessage", {
          tag: pendingDeleteTag ?? "",
        })}
        confirmText={t("common.delete")}
        variant="danger"
        onCancel={() => setPendingDeleteTag(null)}
        onConfirm={() => {
          if (!pendingDeleteTag) return;
          void handleDeleteTag(pendingDeleteTag);
        }}
      />

    </>
  );
};
