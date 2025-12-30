import ReactPlayer from "react-player";
import cx from "classnames";
import { Mic, MicOff, UserSquare2 } from "lucide-react";

import styles from "@/component/Player/index.module.css";

import useVoiceAnalysis from "@/hooks/useVoiceAnalysis";

const Player = (props) => {
  const { url, muted, playing, isActive, userName } = props;
  const { voiceScore, isArtificial, metrics } = useVoiceAnalysis(url);

  return (
    <div
      className={cx(styles.playerContainer, {
        [styles.active]: isActive,
        [styles.notActive]: !isActive,
        [styles.playerHighlighted]: isActive,
      })}
    >
      {url ? (
        <ReactPlayer
          url={url}
          muted={muted}
          playing={playing}
          width="100%"
          height="100%"
        />
      ) : (
        <div className={styles.blackScreen}>
          <div className={styles.avatar}>{userName ? userName[0].toUpperCase() : 'U'}</div>
        </div>
      )}

      <div className={styles.nameOverlay}>
        {userName || 'User'}
        {url && (
          <div className={styles.voiceStats}>
            <span className={cx(styles.voiceBadge, { [styles.artificial]: isArtificial })}>
              {isArtificial ? '🤖 AI Voice' : '👤 Natural'} ({Math.round(voiceScore)})
            </span>
            {metrics && (
              <div style={{ fontSize: '0.7rem', color: '#ccc', marginTop: '2px' }}>
                V: {metrics.variance?.toFixed(1)}/{metrics.threshold?.toFixed(1)} | P: {metrics.pitch?.toFixed(1)}
              </div>
            )}
          </div>
        )}
      </div>

      {!isActive ? (
        muted ? (
          <MicOff className={styles.icon} size={20} />
        ) : (
          <Mic className={styles.icon} size={20} />
        )
      ) : undefined}
    </div>
  );
};

export default Player;
