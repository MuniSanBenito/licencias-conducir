import Image from 'next/image'

interface Props {
  size?: number
  alt?: string
  className?: string
}

export function Icon({ size = 16, alt = 'Logo San Benito', className }: Props = {}) {
  return <Image src="/icon.webp" alt={alt} height={size} width={size} className={className} />
}
