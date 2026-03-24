import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

interface Props {
  size?: number;
}

export function KdMeuPetLogo({ size = 200 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 680 680">
      {/* Fundo circular */}
      <Circle cx="340" cy="340" r="290" fill="#FFF5F0" />

      {/* Palma */}
      <Ellipse cx="340" cy="415" rx="115" ry="105" fill="#E85D24" />
      <Ellipse cx="340" cy="420" rx="72" ry="66" fill="#B83A10" opacity={0.32} />

      {/* Dedo 1 — esquerda */}
      <Path
        d="M198,278 C198,248 218,228 242,228 C266,228 286,248 286,278 C286,310 242,355 242,355 C242,355 198,310 198,278 Z"
        fill="#E85D24"
      />
      <Circle cx="242" cy="275" r="20" fill="white" opacity={0.9} />
      <Circle cx="242" cy="275" r="11" fill="#E85D24" />
      <Circle cx="242" cy="275" r="5" fill="white" opacity={0.9} />

      {/* Dedo 2 — centro */}
      <Path
        d="M296,238 C296,208 316,188 340,188 C364,188 384,208 384,238 C384,270 340,315 340,315 C340,315 296,270 296,238 Z"
        fill="#E85D24"
      />
      <Circle cx="340" cy="235" r="20" fill="white" opacity={0.9} />
      <Circle cx="340" cy="235" r="11" fill="#E85D24" />
      <Circle cx="340" cy="235" r="5" fill="white" opacity={0.9} />

      {/* Dedo 3 — direita */}
      <Path
        d="M394,278 C394,248 414,228 438,228 C462,228 482,248 482,278 C482,310 438,355 438,355 C438,355 394,310 438,278 Z"
        fill="#E85D24"
      />
      <Circle cx="438" cy="275" r="20" fill="white" opacity={0.9} />
      <Circle cx="438" cy="275" r="11" fill="#E85D24" />
      <Circle cx="438" cy="275" r="5" fill="white" opacity={0.9} />
    </Svg>
  );
}
