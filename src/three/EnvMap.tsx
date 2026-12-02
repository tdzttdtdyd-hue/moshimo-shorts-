import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

// まわりの景色（明るい部屋）を映り込みとして使う。車の塗装・メッキ・ガラスのつやが出る
export const EnvMap: React.FC<{intensity?: number}> = ({intensity = 0.8}) => {
  const {gl, scene} = useThree();
  useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = intensity;
    pm.dispose();
  }, [gl, scene, intensity]);
  return null;
};
