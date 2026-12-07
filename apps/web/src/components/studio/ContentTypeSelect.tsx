import { ChoiceGroup } from '@/components/ui/choice-group';
import type {
  StudioContentType,
  StudioEducationalNicheMeta,
  StudioEducationalPresentationMeta,
  StudioFunnyStyleMeta,
} from '@/lib/studio-api';

export function ContentTypeSelect({
  contentType,
  onContentTypeChange,
  funnyStyle,
  onFunnyStyleChange,
  educationalNiche,
  onEducationalNicheChange,
  presentationStyle,
  onPresentationStyleChange,
  funnyStyles = [],
  educationalNiches = [],
  presentationStyles = [],
}: {
  contentType: StudioContentType;
  onContentTypeChange: (value: StudioContentType) => void;
  funnyStyle: string;
  onFunnyStyleChange: (value: string) => void;
  educationalNiche: string;
  onEducationalNicheChange: (value: string) => void;
  presentationStyle: string;
  onPresentationStyleChange: (value: string) => void;
  funnyStyles?: StudioFunnyStyleMeta[];
  educationalNiches?: StudioEducationalNicheMeta[];
  presentationStyles?: StudioEducationalPresentationMeta[];
}) {
  const funnyOptions =
    funnyStyles.length > 0
      ? funnyStyles.map((style) => ({ value: style.id, label: style.label }))
      : [
          { value: 'relatable', label: 'Relatable' },
          { value: 'stubborn', label: 'Stubborn' },
          { value: 'mischievous', label: 'Mischievous' },
        ];
  const nicheOptions =
    educationalNiches.length > 0
      ? educationalNiches.map((niche) => ({ value: niche.id, label: niche.label }))
      : [
          { value: 'general_knowledge', label: 'General Knowledge' },
          { value: 'science', label: 'Science' },
          { value: 'technology', label: 'Technology' },
        ];
  const presentationOptions =
    presentationStyles.length > 0
      ? presentationStyles.map((style) => ({ value: style.id, label: style.label }))
      : [
          { value: 'storytelling', label: 'Storytelling' },
          { value: 'documentary', label: 'Documentary' },
          { value: 'mystery', label: 'Mystery' },
        ];

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <ChoiceGroup
          value={contentType}
          onChange={(value) => onContentTypeChange(value as StudioContentType)}
          options={[
            { value: 'funny', label: 'Funny' },
            { value: 'educational', label: 'Educational' },
          ]}
          size="sm"
        />
        <p className="text-xs text-muted-foreground">
          Characters decide who appears. Content type decides what is created. Each funny style and
          educational niche uses its own creative prompt.
        </p>
      </div>

      {contentType === 'funny' ? (
        <div className="space-y-1.5">
          <div className="text-sm font-medium">Funny style</div>
          <ChoiceGroup
            value={funnyStyle}
            onChange={onFunnyStyleChange}
            options={funnyOptions}
            size="sm"
          />
        </div>
      ) : (
        <>
          <div className="space-y-1.5">
            <div className="text-sm font-medium">Educational niche</div>
            <ChoiceGroup
              value={educationalNiche}
              onChange={onEducationalNicheChange}
              options={nicheOptions}
              size="sm"
            />
          </div>
          <div className="space-y-1.5">
            <div className="text-sm font-medium">Presentation style</div>
            <ChoiceGroup
              value={presentationStyle}
              onChange={onPresentationStyleChange}
              options={presentationOptions}
              size="sm"
            />
            <p className="text-xs text-muted-foreground">
              Niche chooses the subject brain. Presentation chooses how the lesson is told.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
