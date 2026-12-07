import { cn } from '@/lib/utils';
import type { StudioCharacter } from '@/lib/studio-api';

export function CharacterSelect({
  characters,
  selectedIds,
  onChange,
}: {
  characters: StudioCharacter[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}) {
  function toggle(id: string) {
    const selected = selectedIds.includes(id);
    if (selected) {
      if (selectedIds.length === 1) return;
      onChange(selectedIds.filter((current) => current !== id));
      return;
    }
    onChange([...selectedIds, id]);
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {characters.map((character) => {
        const selected = selectedIds.includes(character.id);
        return (
          <button
            key={character.id}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(character.id)}
            className={cn(
              'flex gap-3 rounded-lg border p-3 text-left transition',
              selected
                ? 'border-primary bg-primary/5 ring-1 ring-primary'
                : 'border-border bg-secondary/30 hover:border-primary/40',
            )}
          >
            <img
              src={character.portraitUrl || `/characters/${character.id}.jpg`}
              alt=""
              className="h-20 w-20 shrink-0 rounded-md object-cover"
            />
            <span className="min-w-0">
              <span className="flex items-center justify-between gap-2">
                <span className="font-medium">{character.name}</span>
                <span className="text-xs text-muted-foreground">
                  {selected ? 'Selected' : 'Select'}
                </span>
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {character.species} · {character.clothing}
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">
                Voice {character.voiceId}
                {character.voiceNote ? ` — ${character.voiceNote}` : ''}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
