'use client';

import Link from 'next/link';
import PhotoGalleria from '@/app/components/galleria/index';
import {
  fileDisplayName,
  infrastructureFilePageUrl,
  isInfrastructureFilePreviewable,
} from '@/app/lib/infrastructureFacilityData';
import 'suneditor/dist/css/suneditor.min.css';

export default function InfrastructureDetailContent({ facility }) {
  const galleryImages = (facility?.photos || []).map((file, index) => ({
    itemImageSrc: file.url,
    thumbnailImageSrc: file.url,
    alt: facility?.title || `Photo ${index + 1}`,
    title: file.fileName || `Photo ${index + 1}`,
  }));

  const hasSidebarMeta = Boolean(facility?.smallDescription || facility?.files?.length);

  return (
    <div className="py-8 sm:py-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
        {galleryImages.length ? (
          <div className="min-w-0 w-full lg:flex-[3]">
            <div className="card galleria-demo w-full max-w-full">
              <PhotoGalleria images={galleryImages} />
            </div>
          </div>
        ) : null}

        {hasSidebarMeta ? (
          <div
            className={`min-w-0 w-full space-y-5 ${galleryImages.length ? 'lg:flex-[2]' : ''}`}
          >
            {facility?.smallDescription ? (
              <p className="text-sm leading-7 text-[#4B586E] sm:text-[15px]">
                {facility.smallDescription}
              </p>
            ) : null}

            {facility?.files?.length ? (
              <div className="space-y-2 border-t border-[#E7EDF7] pt-5">
                <h2 className="m-0 text-base font-[600] text-[#1B212F]">Downloads</h2>
                <ul className="m-0 list-none space-y-2 p-0">
                  {facility.files.map((file, index) => {
                    const name = fileDisplayName(file);
                    if (isInfrastructureFilePreviewable(file) && facility?.id) {
                      return (
                        <li key={`${file.url}-${index}`}>
                          <Link
                            href={infrastructureFilePageUrl(facility.id, index)}
                            className="arrow-link inline-flex"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {name}
                            <span className="arrow" />
                          </Link>
                        </li>
                      );
                    }
                    return (
                      <li key={`${file.url}-${index}`}>
                        <a
                          href={file.url}
                          download={file.fileName || undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="arrow-link inline-flex"
                        >
                          {name}
                          <span className="arrow" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {facility?.largeDescription ? (
        <div
          className="sun-editor-editable border-t border-[#E7EDF7] pt-8 text-sm leading-7 text-[#4B586E] sm:pt-10 sm:text-[15px]"
          dangerouslySetInnerHTML={{ __html: facility.largeDescription }}
        />
      ) : null}
    </div>
  );
}
