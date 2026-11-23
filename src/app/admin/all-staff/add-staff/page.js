'use client';

import React, { useRef, useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { InputText } from 'primereact/inputtext';
import { Calendar } from 'primereact/calendar';
import { Dropdown } from 'primereact/dropdown';
import { Button } from 'primereact/button';
import { Toast } from 'primereact/toast';
import Link from 'next/link';
import TextEditor from '@/app/components/common/editor';
import MediaUpload, {
  DEFAULT_MAX_MEDIA_SIZE_MB,
  uploadMediaFile,
} from '@/app/components/common/MediaUpload';

import 'primereact/resources/themes/lara-light-blue/theme.css';
import 'primereact/resources/primereact.min.css';

const STAFF_TYPE_OPTIONS = [
  { label: 'Teaching', value: 'Teaching' },
  { label: 'Non Teaching', value: 'Non Teaching' },
];

const RESUME_ACCEPT =
  '.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const isAllowedResumeFile = (file) => {
  if (!(file instanceof File)) return false;
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  if (type === 'application/pdf' || name.endsWith('.pdf')) return true;
  if (type === 'application/msword' || name.endsWith('.doc')) return true;
  if (
    type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    name.endsWith('.docx')
  ) {
    return true;
  }
  return false;
};

const fieldLabelClass = 'text-[#212325] text-[14px] font-[500]';

export default function AddStaff() {
  const { register, handleSubmit, setValue, formState: { errors }, reset } = useForm();
  const [joiningDate, setJoiningDate] = useState(null);
  const [editorContent, setEditorContent] = useState('');
  const [staffType, setStaffType] = useState('');
  const [staffTypeError, setStaffTypeError] = useState('');
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState('');
  const [mediaError, setMediaError] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [resumePreview, setResumePreview] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [resumeMediaType, setResumeMediaType] = useState('File');
  const [resumeError, setResumeError] = useState('');
  const [isUpdateMode, setIsUpdateMode] = useState(false);
  const [loading, setLoading] = useState(false);

  const user = useSelector((state) => state.auth.user);
  const toast = useRef(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const staffId = searchParams.get('id');

  const handleEditorChange = (value) => {
    setEditorContent(value);
    setValue('details', value);
  };

  useEffect(() => {
    if (staffId) {
      setIsUpdateMode(true);
      fetchStaffData(staffId);
    }
  }, [staffId]);

  const fetchStaffData = async (id) => {
    try {
      setLoading(true);
      const res = await axios.get('/api/stafs/getbyId', {
        params: { id },
        headers: { Authorization: `Bearer ${user?.token}` },
      });

      const staff = res.data.data?.[0]?.StaffData?.data;
      reset({
        name: staff?.name,
        designation: staff?.designation,
        sortNumber:
          staff?.sortNumber !== undefined && staff?.sortNumber !== null
            ? String(staff.sortNumber)
            : '',
        details: staff?.details || '',
      });
      setEditorContent(staff?.details || '');
      setValue('details', staff?.details || '');
      setJoiningDate(staff?.joiningDate ? new Date(staff.joiningDate) : null);
      setStaffType(staff?.staffType || '');
      setMediaPreview(staff?.photo || '');
      setMediaFile(null);
      setMediaError('');
      setResumePreview(staff?.resume || '');
      setResumeFile(null);
      setResumeFileName(staff?.resumeFileName || '');
      setResumeMediaType('File');
      setResumeError('');
      setStaffTypeError('');
    } catch (err) {
      console.error('Failed to fetch staff:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMediaChange = ({ file, previewUrl }) => {
    setMediaFile(file);
    setMediaPreview(previewUrl);
    setMediaError('');
  };

  const handleMediaClear = () => {
    setMediaFile(null);
    setMediaPreview('');
    setMediaError('');
  };

  const handleMediaError = (message) => {
    setMediaError(message);
    toast.current?.show({ severity: 'warn', summary: 'Upload', detail: message, life: 3000 });
  };

  const handleResumeChange = ({ file, previewUrl, mediaType }) => {
    if (file && !isAllowedResumeFile(file)) {
      handleResumeError('Please upload a PDF or Word document.');
      return;
    }
    setResumeFile(file);
    setResumePreview(previewUrl);
    setResumeMediaType(mediaType || 'File');
    if (file?.name) setResumeFileName(file.name);
    setResumeError('');
  };

  const handleResumeClear = () => {
    setResumeFile(null);
    setResumePreview('');
    setResumeFileName('');
    setResumeMediaType('File');
    setResumeError('');
  };

  const handleResumeError = (message) => {
    setResumeError(message);
    toast.current?.show({ severity: 'warn', summary: 'Resume', detail: message, life: 3000 });
  };

  const onSubmit = async (formData) => {
    const { sortNumber: sortNumberInput, ...formFields } = formData;
    if (!staffType) {
      setStaffTypeError('Type is required');
      return;
    }
    setStaffTypeError('');

    if (!mediaPreview && !mediaFile) {
      setMediaError('Photo is required');
      return;
    }

    try {
      setLoading(true);
      const photoUrl = await uploadMediaFile(mediaFile, mediaPreview);
      if (!photoUrl) {
        setMediaError('Photo is required');
        setLoading(false);
        return;
      }

      let resumeUrl = '';
      if (resumePreview || resumeFile) {
        resumeUrl = await uploadMediaFile(resumeFile, resumePreview);
      }

      const sortRaw = sortNumberInput;
      const sortParsed =
        sortRaw === '' || sortRaw === undefined || sortRaw === null
          ? undefined
          : Number(sortRaw);
      const sortNumber =
        sortParsed !== undefined && !Number.isNaN(sortParsed) ? sortParsed : undefined;

      const payload = {
        data: {
          ...formFields,
          details: editorContent,
          joiningDate,
          staffType,
          photo: photoUrl,
          resume: resumeUrl,
          resumeFileName: resumeUrl ? resumeFile?.name || resumeFileName : '',
          ...(sortNumber !== undefined ? { sortNumber } : {}),
        },
        ...(staffId && { _id: staffId }),
      };

      const url = staffId ? `/api/stafs/${staffId}` : '/api/stafs';
      const method = staffId ? 'put' : 'post';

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
          summary: staffId ? 'Updated' : 'Saved',
          detail: `Staff ${staffId ? 'updated' : 'added'} successfully`,
          life: 3000,
        });
        router.push('/admin/all-staff');
      }
    } catch (err) {
      console.error('Failed to submit staff:', err);
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: err.response?.data?.message || 'Failed to save staff',
        life: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex w-full">
      <Toast ref={toast} />
      <div className="p-[20px] xl:p-[25px] w-full">
        <div className="flex justify-between mb-3">
          <h2 className="text-[#19212A] text-[22px] font-[700] m-0">
            {isUpdateMode ? 'Update Staff' : 'Add Staff'}
          </h2>
          <Link href="/admin/all-staff" className="cancelbtn px-4 py-2 leading-none">
            Back
          </Link>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="bg-white card-shadow p-[25px]" noValidate>
          <div className="mx-auto max-w-3xl space-y-3">
            <div className="flex flex-col gap-1">
              <label className={fieldLabelClass}>
                Name <span className="text-red-500">*</span>
              </label>
              <InputText
                {...register('name', { required: 'Name is required' })}
                placeholder="Enter staff name"
                className="border rounded-none"
              />
              {errors.name && <span className="text-red-500 text-sm">{errors.name.message}</span>}
            </div>

            <div className="flex flex-col gap-1">
              <label className={fieldLabelClass}>
                Designation <span className="text-red-500">*</span>
              </label>
              <InputText
                {...register('designation', { required: 'Designation is required' })}
                placeholder="Enter designation"
                className="border rounded-none"
              />
              {errors.designation && (
                <span className="text-red-500 text-sm">{errors.designation.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label className={fieldLabelClass}>Sort number</label>
              <InputText
                {...register('sortNumber', {
                  validate: (value) => {
                    if (value === '' || value == null) return true;
                    const n = Number(value);
                    return !Number.isNaN(n) || 'Enter a valid number';
                  },
                })}
                type="number"
                inputMode="numeric"
                placeholder="Lower numbers appear first on the site"
                className="border rounded-none"
              />
              {errors.sortNumber && (
                <span className="text-red-500 text-sm">{errors.sortNumber.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label className={fieldLabelClass}>
                Type <span className="text-red-500">*</span>
              </label>
              <Dropdown
                value={staffType}
                options={STAFF_TYPE_OPTIONS}
                optionLabel="label"
                optionValue="value"
                onChange={(e) => {
                  setStaffType(e.value);
                  setStaffTypeError('');
                }}
                placeholder="Select type"
                className="w-full border rounded-none"
              />
              {staffTypeError && <span className="text-red-500 text-sm">{staffTypeError}</span>}
            </div>

            <div className="flex flex-col gap-1">
              <label className={fieldLabelClass}>Details / Bio</label>
              <TextEditor
                value={editorContent}
                setEditorContent={setEditorContent}
                onChange={handleEditorChange}
              />
              <input type="hidden" {...register('details')} />
            </div>

            <div className="flex flex-col gap-1">
              <label className={fieldLabelClass}>Joining Date</label>
              <Calendar value={joiningDate} onChange={(e) => setJoiningDate(e.value)} showIcon />
            </div>

            <MediaUpload
              required
              label="Photo"
              allowVideo={false}
              maxSizeMB={DEFAULT_MAX_MEDIA_SIZE_MB}
              previewUrl={mediaPreview}
              file={mediaFile}
              mediaType="Photo"
              error={mediaError}
              onChange={handleMediaChange}
              onClear={handleMediaClear}
              onError={handleMediaError}
            />

            <MediaUpload
              label="Resume"
              allowAllFiles
              accept={RESUME_ACCEPT}
              hintText={`PDF or Word · Max. File Size: ${DEFAULT_MAX_MEDIA_SIZE_MB}MB`}
              maxSizeMB={DEFAULT_MAX_MEDIA_SIZE_MB}
              previewUrl={resumePreview}
              file={resumeFile}
              fileName={resumeFileName}
              mediaType={resumeMediaType}
              error={resumeError}
              onChange={handleResumeChange}
              onClear={handleResumeClear}
              onError={handleResumeError}
            />

            <div className="mt-6 flex justify-center gap-6">
              <Link href="/admin/all-staff" className="cancelbtn px-4 py-2">
                Cancel
              </Link>
              <Button
                type="submit"
                className="text-white bg-primarycolor border-[#af251c] px-4 py-2 rounded-none"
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
