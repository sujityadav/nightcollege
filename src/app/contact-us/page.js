'use client';

import { useEffect, useState } from 'react';
import axios from 'axios';
import SubBanner from '@/app/features/sub-banner';
import 'suneditor/dist/css/suneditor.min.css';

export default function ContactUsPage() {
  const [contact, setContact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadContact = async () => {
      try {
        setLoading(true);
        setError('');
        const response = await axios.get('/api/contact-info/public');
        if (!response.data?.success) {
          throw new Error(response.data?.message || 'Unable to load contact information');
        }
        setContact(response.data.data || null);
      } catch (err) {
        setError(err.response?.data?.message || err.message || 'Unable to load contact information');
        setContact(null);
      } finally {
        setLoading(false);
      }
    };

    loadContact();
  }, []);

  const hasContactInfo = Boolean(contact?.contactInfo?.trim());
  const hasMapLink = Boolean(contact?.googleLocation);
  const hasMapEmbed = Boolean(contact?.googleEmbedUrl);
  const hasAnyContent = hasContactInfo || hasMapLink;

  return (
    <>
      <SubBanner
        title="Contact Us"
        breadcrumbData={[
          { label: 'Home', url: '/' },
          { label: 'Contact Us', url: '' },
        ]}
      />

      <div className="w-full">
        <div className="px300 py-8 pb-16 sm:py-10">
          {loading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-8 w-1/3 rounded bg-[#e8edf5]" />
              <div className="h-48 rounded bg-[#e8edf5]" />
            </div>
          ) : error ? (
            <p className="text-sm text-red-600">{error}</p>
          ) : !hasAnyContent ? (
            <p className="text-sm text-[#6C768B]">
              Contact information is not available yet. Please check back later.
            </p>
          ) : (
            <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
              {hasContactInfo ? (
                <ContactCard
                  className={`min-w-0 ${hasMapLink ? 'lg:flex-[3]' : 'w-full'}`}
                >
                  <h2 className="m-0 mb-4 text-lg font-[600] text-[#1B212F]">Contact information</h2>
                  <div
                    className="sun-editor-editable text-sm leading-7 text-[#4B586E] sm:text-[15px]"
                    dangerouslySetInnerHTML={{ __html: contact.contactInfo }}
                  />
                </ContactCard>
              ) : null}

              {hasMapLink ? (
                <ContactCard
                  className={`min-w-0 space-y-4 ${hasContactInfo ? 'lg:flex-[2]' : 'w-full'}`}
                >
                  <h2 className="m-0 text-lg font-[600] text-[#1B212F]">Location</h2>

                  {hasMapEmbed ? (
                    <div className="overflow-hidden rounded-md border border-[#E7EDF7]">
                      <iframe
                        title="College location on Google Maps"
                        src={contact.googleEmbedUrl}
                        className="block h-[min(70vh,420px)] w-full border-0"
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        allowFullScreen
                      />
                    </div>
                  ) : null}

                  <a
                    href={contact.googleLocation}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="arrow-link inline-flex text-sm font-[600] text-primarycolor"
                  >
                    Open in Google Maps
                    <span className="arrow" />
                  </a>
                </ContactCard>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function ContactCard({ className = '', children }) {
  return (
    <section
      className={`rounded-lg bg-white p-5 shadow-[0_4px_18px_rgba(20,58,119,0.10)] sm:p-8 ${className}`}
    >
      {children}
    </section>
  );
}