import { Download } from "lucide-react";
import { attachmentLabel, type PostAttachment, type PostPicture } from "@/lib/central";
import { cn } from "@/lib/utils";

/**
 * Pictures and files on a dashboard post (central-backend contracts/posts.v1.md).
 * Every URL here was checked by parseDashboardPost (https, the API's own host).
 * Pictures are shown whole, never cropped: flyers are often portrait. Width and
 * height, when known, let the browser keep the space before the file loads.
 */
export function PostPictureImg({
  picture,
  eager = false,
  className,
}: {
  picture: PostPicture;
  eager?: boolean;
  className?: string;
}) {
  return (
    // A plain img: these files come from the backend at run time, after the static build.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={picture.url}
      alt={picture.alt}
      width={picture.width}
      height={picture.height}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      {...(eager ? { fetchPriority: "high" as const } : {})}
      className={cn("block h-auto w-full rounded-2xl bg-ivory object-contain", className)}
    />
  );
}

/** The flyer at the top of a post. */
export function PostCover({ picture }: { picture: PostPicture }) {
  return (
    <figure className="mb-8" data-testid="post-cover">
      <a href={picture.url} target="_blank" rel="noopener noreferrer" className="block">
        <PostPictureImg picture={picture} eager className="max-h-[85vh]" />
        <span className="sr-only">(opens the full picture in a new tab)</span>
      </a>
    </figure>
  );
}

/** More pictures after the text. Tapping one opens it full size. */
export function PostGallery({ images }: { images: PostPicture[] }) {
  return (
    <ul
      className={cn("mt-10 grid gap-4", images.length > 1 && "sm:grid-cols-2")}
      aria-label="Pictures"
      data-testid="post-gallery"
    >
      {images.map((img) => (
        <li key={img.url}>
          <a href={img.url} target="_blank" rel="noopener noreferrer" className="block">
            <PostPictureImg picture={img} className="max-h-[36rem]" />
            <span className="sr-only">(opens the full picture in a new tab)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * Files staff attached (PDFs), with their type and size. No HTML save-as
 * attribute: browsers ignore it across origins; the backend's
 * Content-Disposition: attachment saves the file under its display name.
 */
export function PostAttachments({ files }: { files: PostAttachment[] }) {
  return (
    <div className="mt-10" data-testid="post-attachments">
      <h2 className="text-xs font-semibold tracking-[0.2em] text-gold-ink uppercase">Downloads</h2>
      <ul className="mt-4 space-y-3">
        {files.map((f) => (
          <li key={f.url}>
            <a
              href={f.url}
              className="inline-flex items-center gap-3 rounded-2xl border border-line px-4 py-3 text-navy-950 transition-colors hover:border-gold-ink"
            >
              <Download aria-hidden="true" className="size-4 shrink-0 text-gold-ink" />
              <span className="font-semibold">{f.name}</span>
              <span className="text-sm text-muted">{attachmentLabel(f)}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
