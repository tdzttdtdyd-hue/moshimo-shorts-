import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {CameraRig} from '../lib/CameraRig';
import {SpaceBackdrop, Stars} from '../three/Earth';
import {PreloadEarth, RealEarth} from './RealEarth';

export const JitenTest: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <PreloadEarth />
      <Stage bg="#000" shadows={false} width={1920} height={1080}>
        <CameraRig keys={[{f: 0, pos: [0, 0.4, 3.3], look: [0, 0, 0], fov: 40}]} />
        <SpaceBackdrop radius={300} />
        <Stars radius={280} count={2000} />
        <RealEarth sun={[1, 0.2, 0.9]} spin={f < 30 ? 2.6 : 4.0} storm={f > 50 ? 1 : 0} />
      </Stage>
    </AbsoluteFill>
  );
};
