import type { ImageMetadata } from 'astro';
import polanalyserLogo from '../../images/polanalyser_logo.png';

interface Software {
  id: string;
  title: string;
  image?: ImageMetadata | ImageMetadata[];
  description: string;
  links: Record<string, string>;
}

export const software: Software[] = [
  {
    id: 'polanalyser',
    title: 'Polanalyser',
    image: polanalyserLogo,
    description: 'An open-source Python library for analyzing polarization images. It demosaics raw camera data, estimates Stokes vectors and Mueller matrices, and visualizes the degree and angle of linear polarization.',
    links: {
      GitHub: 'https://github.com/elerac/polanalyser',
      PyPI: 'https://pypi.org/project/polanalyser/',
    },
  },
];
