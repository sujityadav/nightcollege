'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { Roboto_Slab } from 'next/font/google';
import SubBanner from '@/app/features/sub-banner';
import { splitQuickLinksIntoColumns } from '@/app/utils/quickLinkPublic';

const roboto_slab = Roboto_Slab({
  weight: ['100', '200', '300', '400', '500', '600', '700', '800', '900'],
  subsets: ['latin'],
  display: 'swap',
});

const COLUMN_COUNT = 4;

export default function CommitteesListPage() {
  const [committees, setCommittees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadCommittees = async () => {
      try {
        setLoading(true);
        setError('');
        const response = await axios.get('/api/commities/public');
        if (!response.data?.success) {
          throw new Error(response.data?.message || 'Unable to load committees');
        }
        setCommittees(response.data.data || []);
      } catch (err) {
        setError(err.message || 'Unable to load committees');
        setCommittees([]);
      } finally {
        setLoading(false);
      }
    };

    loadCommittees();
  }, []);

  const columns = useMemo(
    () =>
      splitQuickLinksIntoColumns(
        committees.map((item) => ({
          id: item.id,
          title: item.title,
          href: `/committees/${item.slug}?id=${item.id}`,
        })),
        COLUMN_COUNT
      ),
    [committees]
  );

  return (
    <>
      <SubBanner
        title="Committees"
        breadcrumbData={[
          { label: 'Home', url: '/' },
          { label: 'Committees', url: '' },
        ]}
      />
      <div className="w-full bg-[#f5f5f5] py50">
        <div className="px300">
          <div className="title pb30">
            <div className={roboto_slab.className}>
              <h1 className="font26 font-[700] leading-[140%] text-[#1B212F]">Committees</h1>
            </div>
          </div>

          <div className="px-2 text-[#5a5a5a] sm:px-5">
            {loading ? (
              <p className="text-center text-[#6C768B]">Loading committees...</p>
            ) : error ? (
              <p className="text-center text-sm text-red-600">{error}</p>
            ) : !committees.length ? (
              <p className="text-center text-[#6C768B]">No committees available.</p>
            ) : (
              <div className="quicklink grid grid-cols-1 gap-6 font15 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
                {columns.map((columnLinks, columnIndex) => (
                  <ul
                    key={`committee-col-${columnIndex}`}
                    className="list-disc space-y-3 break-words sm:pl-5"
                  >
                    {columnLinks.map((item) => (
                      <li key={item.id}>
                        <Link href={item.href} className="hover:text-primarycolor">
                          {item.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}