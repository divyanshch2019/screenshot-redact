import Head from 'next/head'

interface SEOProps {
  title: string
  description: string
  canonical?: string
  noindex?: boolean
  /** og:image absolute URL or path — default /og.png (1200×630 recommended) */
  ogImage?: string
  ogType?: 'website' | 'article'
}

const SITE_NAME = 'PixelCloak'
const SITE_URL = 'https://pixelcloak.app'
const DEFAULT_OG_IMAGE = `${SITE_URL}/og.png`

export default function SEO({
  title,
  description,
  canonical,
  noindex = false,
  ogImage,
  ogType = 'website',
}: SEOProps) {
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} – ${SITE_NAME}`
  const ogImg = ogImage ?? DEFAULT_OG_IMAGE
  const canonicalUrl = canonical ? `${SITE_URL}${canonical}` : undefined

  return (
    <Head>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {noindex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow" />
      )}
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}

      {/* Open Graph */}
      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
      <meta property="og:image" content={ogImg} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImg} />
    </Head>
  )
}
