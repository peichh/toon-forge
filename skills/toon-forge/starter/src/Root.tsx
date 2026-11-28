import { Composition } from 'remotion';
import { Cover, coverMetadata } from './Cover';
import { CastSheet, castSheetMetadata } from './CastSheet';

// Register your film here: <Composition id="MyFilm" component={MyFilm} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
export const Root: React.FC = () => (
  <>
    <Composition id="CastSheet" component={CastSheet} defaultProps={{ cast: {} }} calculateMetadata={castSheetMetadata} durationInFrames={1} fps={30} width={1600} height={1320} />
    <Composition id="Cover" component={Cover} defaultProps={{ image: 'cover/frame.jpg', width: 1080, height: 1920 }} calculateMetadata={coverMetadata} durationInFrames={1} fps={30} width={1080} height={1920} />
  </>
);
