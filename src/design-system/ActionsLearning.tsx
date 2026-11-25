import { Icon } from "./icons";

/** Navigation / Actions & Learning. The open-hand-and-drop icon means exactly one thing in Uater:
 *  it opens the "Actions and learning" screen. One component, one label, one destination, everywhere. */
export function ActionsLearningButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button className="x-circle ds-actions-btn" aria-label="Actions and learning" onClick={onOpen}>
      <Icon name="help" size={20} />
    </button>
  );
}
