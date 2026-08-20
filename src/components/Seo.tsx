import { Helmet } from "react-helmet-async";

const SITE_URL = "https://studyplannerplus.lovable.app";
const DEFAULT_IMAGE =
  "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/927fdea6-3c21-4102-9bf7-db8fa7d663d2/id-preview-77a32f58--f6e87835-a0f1-4666-afd3-821a8f9bdcac.lovable.app-1771694664525.png";

interface SeoProps {
  title: string;
  description: string;
  /** Route path, e.g. "/how-to-use". Used for canonical + og:url. */
  path: string;
  image?: string;
  type?: "website" | "article";
  noindex?: boolean;
  /** Optional extra JSON-LD for this page. */
  jsonLd?: Record<string, unknown>;
}

const Seo = ({
  title,
  description,
  path,
  image = DEFAULT_IMAGE,
  type = "website",
  noindex = false,
  jsonLd,
}: SeoProps) => {
  const url = `${SITE_URL}${path === "/" ? "/" : path}`;

  return (
    <Helmet prioritizeSeoTags>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      {noindex && <meta name="robots" content="noindex, nofollow" />}

      <meta property="og:type" content={type} />
      <meta property="og:site_name" content="StudyPlanner+" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={image} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />

      {jsonLd && (
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      )}
    </Helmet>
  );
};

export default Seo;
