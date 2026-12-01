'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import axios from 'axios';
import { format } from 'date-fns';
import { Toast } from 'primereact/toast';
import { confirmDialog, ConfirmDialog } from 'primereact/confirmdialog';
import CommonDataTable from '@/app/components/common/DataTable';

const actionColumnStyle = {
  minWidth: '4rem',
  background: '#fbf7dc',
  zIndex: 1,
  boxShadow: '-4px 0 6px -1px rgba(0, 0, 0, 0.1)',
};

export default function ViewCommitteePage() {
  const searchParams = useSearchParams();
  const committeeId = searchParams.get('id') || '';
  const [committeeTitle, setCommitteeTitle] = useState('');
  const [yearRows, setYearRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const toast = useRef(null);

  const loadYears = useCallback(async () => {
    if (!committeeId) return;
    try {
      setLoading(true);
      const response = await axios.get('/api/commities/admin/years', {
        params: { committeeId },
      });
      if (response?.data?.success) {
        setCommitteeTitle(response.data.data?.title || '');
        setYearRows(response.data.data?.years || []);
      }
    } catch {
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to load committee years',
        life: 3000,
      });
    } finally {
      setLoading(false);
    }
  }, [committeeId]);

  useEffect(() => {
    loadYears();
  }, [loadYears]);

  const handleDelete = async (id) => {
    try {
      const response = await axios.delete(`/api/commities/${id}`);
      if (response?.data?.success) {
        loadYears();
        toast.current?.show({
          severity: 'success',
          summary: 'Deleted',
          detail: 'Year data deleted',
          life: 3000,
        });
      }
    } catch {
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to delete',
        life: 3000,
      });
    }
  };

  const confirmDelete = (id) => {
    confirmDialog({
      message: 'Delete this year data for the committee?',
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Yes, Delete',
      rejectClassName: 'p-button-text',
      acceptClassName: 'p-button-danger',
      accept: () => handleDelete(id),
    });
  };

  const columns = [
    {
      header: 'Year',
      body: (row) => row.yearLabel || '—',
      style: { minWidth: '10rem' },
    },
    {
      header: 'Description',
      body: (row) => row.smallDescription || '—',
      style: { minWidth: '14rem' },
    },
    {
      header: 'Created At',
      body: (row) => (row.createdAt ? format(new Date(row.createdAt), 'dd MMM yyyy') : '—'),
      style: { minWidth: '8rem' },
    },
    {
      header: 'Action',
      body: (row) => (
        <div className="flex justify-center items-center gap-4">
          <Link
            href={`/admin/all-committees/add-committee-year?committeeId=${committeeId}&id=${row.id}`}
            className="leading-none"
            title="Edit"
          >
            <i className="pi pi-pen-to-square text-[18px]" />
          </Link>
          <button
            type="button"
            onClick={() => confirmDelete(row.id)}
            className="leading-none bg-transparent border-0 cursor-pointer text-red-500 p-0"
            title="Delete"
          >
            <i className="pi pi-trash text-[18px]" />
          </button>
        </div>
      ),
      align: 'center',
      style: actionColumnStyle,
    },
  ];

  if (!committeeId) {
    return (
      <div className="p-5">
        <p className="text-sm text-[#6C768B]">Missing committee id.</p>
        <Link href="/admin/all-committees" className="text-primarycolor underline">
          Back
        </Link>
      </div>
    );
  }

  return (
    <div className="min-w-0 flex-1 p-5">
      <Toast ref={toast} />
      <ConfirmDialog />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="m-0 text-[22px] font-[700] text-[#19212A]">
            {committeeTitle || 'Committee'}
          </h2>
          <p className="mt-1 text-sm text-[#6C768B]">Year-wise committee data</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/all-committees" className="cancelbtn px-4 py-2 leading-none">
            Back
          </Link>
          <Link
            href={`/admin/all-committees/add-committee-year?committeeId=${committeeId}`}
            className="flex items-center gap-2 border border-[#af251c] bg-primarycolor px-[14px] py-[8px] text-white"
          >
            <i className="pi pi-plus text-[14px]" /> Add Year Data
          </Link>
        </div>
      </div>

      <CommonDataTable
        value={yearRows}
        columns={columns}
        loading={loading}
        headerTitle="Years"
        dataTableProps={{ dataKey: 'id' }}
      />
    </div>
  );
}