import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, Space, Typography, Select, DatePicker, Table, Button, Modal, Form, Input, TimePicker, message, Radio, InputNumber, Upload, Image, Tag } from 'antd'
import dayjs from 'dayjs'
import {
  teacherAssignedClassrooms,
  teacherCreateActivityPlan,
  teacherUpdateActivityPlan,
  teacherListActivities,
  teacherGetActivityParticipation,
  teacherSetActivityParticipation,
  teacherUploadActivityPhoto,
  teacherListActivityPhotos,
} from '../api/client'

export default function Activities() {
  const [classes, setClasses] = useState([])
  const [selectedClass, setSelectedClass] = useState(undefined)
  const [range, setRange] = useState([dayjs().startOf('day'), dayjs().endOf('day')])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [activities, setActivities] = useState([])

  // Create/edit modals
  const [createOpen, setCreateOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form] = Form.useForm()
  const [editForm] = Form.useForm()

  // Participation modal
  const [partOpen, setPartOpen] = useState(false)
  const [partLoading, setPartLoading] = useState(false)
  const [participants, setParticipants] = useState([])
  const [partActivity, setPartActivity] = useState(null)

  // Photos modal
  const [photoOpen, setPhotoOpen] = useState(false)
  const [photoActivity, setPhotoActivity] = useState(null)
  const [photos, setPhotos] = useState([])

  const classOptions = useMemo(() => (classes || []).map(c => ({ label: `${c.name} (${c.school_year})`, value: c.id })), [classes])

  const loadClasses = useCallback(async () => {
    try {
      const res = await teacherAssignedClassrooms()
      setClasses(res || [])
      if (!selectedClass && res && res.length > 0) setSelectedClass(res[0].id)
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Không thể tải lớp được phân công')
    }
  }, [selectedClass])

  const loadActivities = useCallback(async () => {
    if (!selectedClass) return
    setLoading(true); setError('')
    try {
      const from_date = range?.[0]?.format('YYYY-MM-DD')
      const to_date = range?.[1]?.format('YYYY-MM-DD')
      const rows = await teacherListActivities({ classroom_id: selectedClass, from_date, to_date })
      setActivities(rows || [])
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Không thể tải hoạt động')
    } finally { setLoading(false) }
  }, [selectedClass, range])

  useEffect(() => { loadClasses() }, [loadClasses])
  useEffect(() => { loadActivities() }, [loadActivities])

  const onCreate = async () => {
    try {
      const values = await form.validateFields()
      const start_at = values.start_date && values.start_time ? values.start_date.hour(values.start_time.hour()).minute(values.start_time.minute()).second(0).toISOString() : null
      const end_at = values.end_date && values.end_time ? values.end_date.hour(values.end_time.hour()).minute(values.end_time.minute()).second(0).toISOString() : null
      await teacherCreateActivityPlan({
        classroom_id: selectedClass,
        title: values.title,
        description: values.description || null,
        start_at,
        end_at,
      })
      message.success('Đã tạo kế hoạch hoạt động')
      setCreateOpen(false)
      form.resetFields()
      loadActivities()
    } catch (err) {
      if (err?.errorFields) return
      message.error(err?.response?.data?.message || err?.message || 'Tạo hoạt động thất bại')
    }
  }

  const openEdit = (row) => {
    setEditing(row)
    editForm.setFieldsValue({
      title: row.title,
      description: row.description,
      start_date: row.start_at ? dayjs(row.start_at) : null,
      end_date: row.end_at ? dayjs(row.end_at) : null,
      start_time: row.start_at ? dayjs(row.start_at) : null,
      end_time: row.end_at ? dayjs(row.end_at) : null,
    })
    setEditOpen(true)
  }

  const onUpdate = async () => {
    try {
      const values = await editForm.validateFields()
      const start_at = values.start_date && values.start_time ? values.start_date.hour(values.start_time.hour()).minute(values.start_time.minute()).second(0).toISOString() : null
      const end_at = values.end_date && values.end_time ? values.end_date.hour(values.end_time.hour()).minute(values.end_time.minute()).second(0).toISOString() : null
      await teacherUpdateActivityPlan(editing.id, {
        title: values.title || null,
        description: values.description || null,
        start_at,
        end_at,
      })
      message.success('Đã cập nhật hoạt động')
      setEditOpen(false)
      loadActivities()
    } catch (err) {
      if (err?.errorFields) return
      message.error(err?.response?.data?.message || err?.message || 'Cập nhật hoạt động thất bại')
    }
  }

  // Participation
  const openParticipation = async (row) => {
    setPartActivity(row)
    setPartOpen(true)
    setPartLoading(true)
    try {
      const data = await teacherGetActivityParticipation(row.id)
      setParticipants((data || []).map(d => ({
        child_id: d.id,
        full_name: d.full_name,
        status: d.status ?? 1, // default registered
        rating: d.rating ?? null,
        note: d.note ?? '',
      })))
    } catch (err) {
      message.error(err?.response?.data?.message || err?.message || 'Không thể tải danh sách tham gia')
    } finally { setPartLoading(false) }
  }

  const onSaveParticipation = async () => {
    if (!partActivity) return
    try {
      await teacherSetActivityParticipation(partActivity.id, participants.map(p => ({
        child_id: p.child_id,
        status: Number(p.status),
        rating: p.rating != null ? Number(p.rating) : null,
        note: p.note || null,
      })))
      message.success('Đã lưu đánh giá tham gia')
      setPartOpen(false)
    } catch (err) {
      message.error(err?.response?.data?.message || err?.message || 'Lưu đánh giá tham gia thất bại')
    }
  }

  const partColumns = [
    { title: 'Họ tên', dataIndex: 'full_name' },
    { title: 'Trạng thái', dataIndex: 'status', render: (_, row) => (
      <Radio.Group value={row.status} onChange={(e) => setParticipants(prev => prev.map(p => p.child_id===row.child_id ? { ...p, status: e.target.value } : p))}>
        <Radio value={0}>Không tham gia</Radio>
        <Radio value={1}>Đăng ký</Radio>
        <Radio value={2}>Tham gia</Radio>
      </Radio.Group>
    ) },
    { title: 'Đánh giá', dataIndex: 'rating', render: (_, row) => (
      <InputNumber min={1} max={5} value={row.rating} onChange={(v) => setParticipants(prev => prev.map(p => p.child_id===row.child_id ? { ...p, rating: v } : p))} />
    ) },
    { title: 'Ghi chú', dataIndex: 'note', render: (_, row) => (
      <Input value={row.note} onChange={(e) => setParticipants(prev => prev.map(p => p.child_id===row.child_id ? { ...p, note: e.target.value } : p))} />
    ) },
  ]

  // Photos
  const openPhotos = async (row) => {
    setPhotoActivity(row)
    setPhotoOpen(true)
    try {
      const urls = await teacherListActivityPhotos(row.id)
      setPhotos(urls || [])
    } catch (err) {
      message.error(err?.response?.data?.message || err?.message || 'Không thể tải ảnh hoạt động')
    }
  }

  const toBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })

  const onUploadPhoto = async (file) => {
    try {
      if (!photoActivity) return false
      const b64 = await toBase64(file)
      const res = await teacherUploadActivityPhoto(photoActivity.id, b64)
      setPhotos(prev => [ ...(prev || []), res?.url ])
      message.success('Đã tải ảnh hoạt động')
    } catch (err) {
      message.error(err?.response?.data?.message || err?.message || 'Tải ảnh thất bại')
    }
    return false // prevent auto upload
  }

  const columns = [
    { title: 'Tiêu đề', dataIndex: 'title', render: (v) => <b>{v}</b> },
    { title: 'Bắt đầu', dataIndex: 'start_at', render: (v) => v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '-' },
    { title: 'Kết thúc', dataIndex: 'end_at', render: (v) => v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '-' },
    { title: 'Mô tả', dataIndex: 'description' },
    { title: 'Tạo bởi', dataIndex: 'created_by', render: () => <Tag color="blue">Giáo viên</Tag> },
    { title: 'Thao tác', key: 'actions', render: (_, row) => (
      <Space>
        <Button onClick={() => openEdit(row)}>Sửa</Button>
        <Button onClick={() => openParticipation(row)} type="primary">Đánh giá tham gia</Button>
        <Button onClick={() => openPhotos(row)}>Ảnh hoạt động</Button>
      </Space>
    ) },
  ]

  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <Typography.Title level={3}>Hoạt động</Typography.Title>
      {error && <Typography.Text type="danger">{error}</Typography.Text>}

      <Space wrap>
        <Select style={{ minWidth: 260 }} value={selectedClass} options={classOptions} onChange={setSelectedClass} placeholder="Chọn lớp" />
        <DatePicker.RangePicker value={range} onChange={setRange} format="YYYY-MM-DD" />
        <Button type="primary" onClick={() => setCreateOpen(true)} disabled={!selectedClass}>Tạo kế hoạch</Button>
      </Space>

      <Card>
        <Table rowKey="id" loading={loading} dataSource={activities} columns={columns} pagination={{ pageSize: 10 }} size="middle" />
      </Card>

      {/* Create Modal */}
      <Modal title="Tạo kế hoạch hoạt động" open={createOpen} onOk={onCreate} onCancel={() => setCreateOpen(false)} okText="Tạo" cancelText="Hủy">
        <Form form={form} layout="vertical">
          <Form.Item label="Tiêu đề" name="title" rules={[{ required: true }]}>
            <Input placeholder="Tên hoạt động" />
          </Form.Item>
          <Form.Item label="Mô tả" name="description">
            <Input.TextArea placeholder="Mô tả chi tiết" rows={3} />
          </Form.Item>
          <Space>
            <Form.Item label="Ngày bắt đầu" name="start_date"><DatePicker /></Form.Item>
            <Form.Item label="Giờ bắt đầu" name="start_time"><TimePicker format="HH:mm" /></Form.Item>
          </Space>
          <Space>
            <Form.Item label="Ngày kết thúc" name="end_date"><DatePicker /></Form.Item>
            <Form.Item label="Giờ kết thúc" name="end_time"><TimePicker format="HH:mm" /></Form.Item>
          </Space>
        </Form>
      </Modal>

      {/* Edit Modal */}
      <Modal title="Sửa kế hoạch hoạt động" open={editOpen} onOk={onUpdate} onCancel={() => setEditOpen(false)} okText="Lưu" cancelText="Hủy">
        <Form form={editForm} layout="vertical">
          <Form.Item label="Tiêu đề" name="title" rules={[{ required: true }]}>
            <Input placeholder="Tên hoạt động" />
          </Form.Item>
          <Form.Item label="Mô tả" name="description">
            <Input.TextArea placeholder="Mô tả chi tiết" rows={3} />
          </Form.Item>
          <Space>
            <Form.Item label="Ngày bắt đầu" name="start_date"><DatePicker /></Form.Item>
            <Form.Item label="Giờ bắt đầu" name="start_time"><TimePicker format="HH:mm" /></Form.Item>
          </Space>
          <Space>
            <Form.Item label="Ngày kết thúc" name="end_date"><DatePicker /></Form.Item>
            <Form.Item label="Giờ kết thúc" name="end_time"><TimePicker format="HH:mm" /></Form.Item>
          </Space>
        </Form>
      </Modal>

      {/* Participation Modal */}
      <Modal title={`Đánh giá tham gia: ${partActivity?.title || ''}`} open={partOpen} onOk={onSaveParticipation} onCancel={() => setPartOpen(false)} okText="Lưu" cancelText="Đóng" width={800}>
        <Table rowKey="child_id" loading={partLoading} dataSource={participants} columns={partColumns} pagination={{ pageSize: 8 }} />
      </Modal>

      {/* Photos Modal */}
      <Modal title={`Ảnh hoạt động: ${photoActivity?.title || ''}`} open={photoOpen} onCancel={() => setPhotoOpen(false)} footer={<Button onClick={() => setPhotoOpen(false)}>Đóng</Button>} width={800}>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Upload beforeUpload={onUploadPhoto} showUploadList={false}><Button>Tải ảnh</Button></Upload>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12 }}>
            {(photos || []).map((url, idx) => (
              <Image key={idx} src={url} width={160} height={120} style={{ objectFit: 'cover' }} />
            ))}
          </div>
        </Space>
      </Modal>
    </Space>
  )
}