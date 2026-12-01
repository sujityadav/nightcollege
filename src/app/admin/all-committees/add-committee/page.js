'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';
import { Toast } from 'primereact/toast';
import Link from 'next/link';
import { getCommitteePayload, isCommitteeParentData, isCommitteeYearData } from '@/app/lib/committeeData';

export default function AddCommitteePage() {
  const { register, handleSubmit, formState: { errors }, reset } = useForm();
  const [loading, setLoading] = useState(false);

  const user = useSelector((state) => state.auth.user);
  const toast = useRef(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const committeeId = searchParams.get('id');
  const isUpdateMode = Boolean(committeeId);

  useEffect(() => {
    if (!committeeId) return;

    const fetchCommittee = async () => {
      try {
        setLoading(true);
        const res = await axios.get('/api/commities/getbyId', {
          params: { id: committeeId },
          headers: { Authorization: `Bearer ${user?.token}` },
        });

        const event = res.data.data?.[0];
        const data = getCommitteePayload(event) || {};

        if (isCommitteeYearData(data) && !isCommitteeParentData(data)) {
          router.replace(`/admin/all-committees/view-committee?id=${committeeId}`);
          return;
        }

        reset({
          title: data.title || '',
          sortOrder: data.sortOrder ?? '',
        });
      } catch {
        toast.current?.show({
          severity: 'error',
          summary: 'Error',
          detail: 'Could not load committee',
          life: 3000,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchCommittee();
  }, [committeeId, reset, user?.token]);

  const onSubmit = async (formData) => {
    setLoading(true);
    try {
      const payload = {
        data: {
          title: formData.title.trim(),
          sortOrder: Number(formData.sortOrder),
          recordType: 'committee',
          hasActivities: true,
        },
      };

      const url = committeeId ? `/api/commities/${committeeId}` : '/api/commities';
      const method = committeeId ? 'put' : 'post';

      const response = await axios({
        method,
        url,
        data: payload,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user?.token}`,
        },
      });

      if (response?.data?.success) {
        toast.current.show({
          severity: 'success',
          summary: committeeId ? 'Updated' : 'Saved',
          detail: `Committee ${committeeId ? 'updated' : 'created'} successfully`,
          life: 3000,
        });
        router.push('/admin/all-committees');
      }
    } catch (err) {
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: err.response?.data?.message || 'Could not save committee',
        life: 4000,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex w-full">
      <Toast ref={toast} />
      <div className="w-full p-[20px] xl:p-[25px]">
        <h2 className="mb-3 text-[22px] font-[700] text-[#19212A]">
          {isUpdateMode ? 'Update Committee' : 'Add Committee'}
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} className="bg-white card-shadow p-[25px]" noValidate>
          <div className="space-y-4 px-4 sm:px-6 md:px-10 lg:px-20 xl:px-[250px]">
            <div className="flex flex-col gap-1">
              <label>
                Committee Title <span className="text-red-500">*</span>
              </label>
              <InputText {...register('title', { required: true })} placeholder="Enter committee title" />
              {errors.title && <span className="text-sm text-red-500">This field is required</span>}
            </div>

            <div className="flex flex-col gap-1">
              <label>
                Sort Order <span className="text-red-500">*</span>
              </label>
              <InputText
                type="number"
                min="0"
                {...register('sortOrder', {
                  required: 'Sort order is required',
                  min: { value: 0, message: 'Sort order cannot be negative' },
                })}
                placeholder="Enter sort order"
              />
              {errors.sortOrder && (
                <span className="text-sm text-red-500">
                  {errors.sortOrder.message || 'This field is required'}
                </span>
              )}
            </div>

            <p className="text-sm text-[#6C768B]">
              After saving, open the committee from the list to add year-wise data.
            </p>

            <div className="mt-6 flex justify-center gap-6">
              <Link href="/admin/all-committees" className="cancelbtn px-4 py-2">
                Cancel
              </Link>
              <Button
                type="submit"
                className="rounded-none border-[#af251c] bg-primarycolor px-4 py-2 text-white"
                loading={loading}
              >
                {isUpdateMode ? 'Update' : 'Save'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}