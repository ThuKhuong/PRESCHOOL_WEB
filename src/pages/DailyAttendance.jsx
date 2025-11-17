import { useEffect, useMemo, useState, useCallback } from 'react'
import { Card, Space, Typography, Select, DatePicker, Table, Radio, TimePicker, Input, Button, Upload, message, Tag } from 'antd'
import dayjs from 'dayjs'
import { teacherAssignedClassrooms, teacherAttendanceList, teacherMarkAttendance, teacherMarkAllAttendance, teacherUploadProof } from '../api/client'

export default function DailyAttendance() {
  const [classes, setClasses] = useState([])
  const [selectedClass, setSelectedClass] = useState(undefined)
  const [date, setDate] = useState(dayjs())
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [rows, setRows] = useState([])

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

  const loadAttendance = useCallback(async () => {
    if (!selectedClass) return
    setLoading(true); setError('')
    try {
      const res = await teacherAttendanceList({ classroom_id: selectedClass, date: date.format('YYYY-MM-DD') })
      const data = (res?.children || []).map(ch => ({
        key: ch.id,
        id: ch.id,
        full_name: ch.full_name,
        gender: ch.gender,
        birth_date: ch.birth_date,
        status: ch.attendance?.status ?? null,
        checkin_at: ch.attendance?.checkin_at ? dayjs(ch.attendance.checkin_at) : null,
        checkout_at: ch.attendance?.checkout_at ? dayjs(ch.attendance.checkout_at) : null,
        note: ch.attendance?.note ?? '',
        proof_photo: ch.attendance?.proof_photo ?? null,
      }))
      setRows(data)
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Không thể tải danh sách điểm danh')
    } finally {
      setLoading(false)
    }
  }, [selectedClass, date])

  useEffect(() => { loadClasses() }, [loadClasses])
  useEffect(() => { loadAttendance() }, [loadAttendance])

  const onChangeRow = (id, patch) => {
    setRows(prev => prev.map(r => r.id === id ? { ...r, ...patch } : r))
  }

  const onSaveRow = async (row) => {
    try {
      await teacherMarkAttendance({
        classroom_id: selectedClass,
        entries: [{
          child_id: row.id,
          status: Number(row.status),
          checkin_at: row.checkin_at ? row.checkin_at.toISOString() : null,
          checkout_at: row.checkout_at ? row.checkout_at.toISOString() : null,
          note: row.note || null,
          proof_photo: row.proof_photo || null,
        }]
      })
      message.success('Đã lưu điểm danh')
      loadAttendance()
    } catch (err) {
      message.error(err?.response?.data?.message || err?.message || 'Lưu điểm danh thất bại')
    }
  }

  const onMarkAll = async (status) => {
    try {
      await teacherMarkAllAttendance({ classroom_id: selectedClass, status })
      message.success('Đã điểm danh nhanh toàn lớp')
      loadAttendance()
    } catch (err) {
      message.error(err?.response?.data?.message || err?.message || 'Điểm danh nhanh thất bại')
    }
  }

  const onUploadProof = async (file, row) => {
    try {
      const toBase64 = (f) => new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(f)
      })
      const b64 = await toBase64(file)
      const res = await teacherUploadProof({ image_base64: b64 })
      onChangeRow(row.id, { proof_photo: res.url })
      message.success('Đã tải ảnh minh chứng')
    } catch (err) {
      message.error(err?.response?.data?.message || err?.message || 'Tải ảnh thất bại')
    }
    return false // prevent default upload
  }

  const onExportCSV = () => {
    const headers = ['Họ tên','Giới tính','Ngày sinh','Trạng thái','Check-in','Check-out','Lý do','Ảnh minh chứng']
    const lines = rows.map(r => [
      r.full_name,
      r.gender === 1 ? 'Bé gái' : r.gender === 0 ? 'Bé trai' : '-',
      dayjs(r.birth_date).format('DD/MM/YYYY'),
      r.status === 1 ? 'Có mặt' : r.status === 0 ? 'Vắng' : r.status === 2 ? 'Xin phép' : '-',
      r.checkin_at ? r.checkin_at.format('HH:mm') : '',
      r.checkout_at ? r.checkout_at.format('HH:mm') : '',
      r.note || '',
      r.proof_photo || ''
    ].map(x => `"${String(x).replace(/"/g,'""')}"`).join(','))
    const csv = [headers.join(','), ...lines].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `diem-danh_${date.format('YYYY-MM-DD')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const columns = [
    { title: 'Họ tên', dataIndex: 'full_name' },
    { title: 'Giới tính', dataIndex: 'gender', render: (g) => g === 1 ? <Tag color="magenta">Bé gái</Tag> : g === 0 ? <Tag color="blue">Bé trai</Tag> : '-' },
    { title: 'Ngày sinh', dataIndex: 'birth_date', render: (v) => dayjs(v).format('DD/MM/YYYY') },
    { title: 'Trạng thái', dataIndex: 'status', render: (_, row) => (
      <Radio.Group value={row.status} onChange={(e) => onChangeRow(row.id, { status: e.target.value })}>
        <Radio value={1}>Có mặt</Radio>
        <Radio value={0}>Vắng</Radio>
        <Radio value={2}>Xin phép</Radio>
      </Radio.Group>
    ) },
    { title: 'Check-in', dataIndex: 'checkin_at', render: (_, row) => (
      <TimePicker value={row.checkin_at} onChange={(v) => onChangeRow(row.id, { checkin_at: v })} format="HH:mm" />
    ) },
    { title: 'Check-out', dataIndex: 'checkout_at', render: (_, row) => (
      <TimePicker value={row.checkout_at} onChange={(v) => onChangeRow(row.id, { checkout_at: v })} format="HH:mm" />
    ) },
    { title: 'Lý do', dataIndex: 'note', render: (_, row) => (
      <Input value={row.note} onChange={(e) => onChangeRow(row.id, { note: e.target.value })} placeholder="Ghi chú lý do nghỉ (nếu có)" />
    ) },
    { title: 'Ảnh minh chứng', dataIndex: 'proof_photo', render: (_, row) => (
      <Space>
        {row.proof_photo ? <a href={row.proof_photo} target="_blank" rel="noreferrer">Xem ảnh</a> : null}
        <Upload beforeUpload={(file) => onUploadProof(file, row)} showUploadList={false}>
          <Button>Tải ảnh</Button>
        </Upload>
      </Space>
    ) },
    { title: 'Lưu', render: (_, row) => (
      <Button type="primary" onClick={() => onSaveRow(row)} disabled={row.status === null}>Lưu</Button>
    ) }
  ]

  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <Typography.Title level={3}>Điểm danh hằng ngày</Typography.Title>
      {error && <Typography.Text type="danger">{error}</Typography.Text>}

      <Space wrap>
        <Select style={{ minWidth: 260 }} value={selectedClass} options={classOptions} onChange={setSelectedClass} placeholder="Chọn lớp" />
        <DatePicker value={date} onChange={setDate} format="YYYY-MM-DD" />
        <Button onClick={() => onMarkAll(1)}>Đánh dấu Có mặt toàn lớp</Button>
        <Button onClick={() => onMarkAll(0)}>Đánh dấu Vắng toàn lớp</Button>
        <Button onClick={() => onMarkAll(2)}>Đánh dấu Xin phép toàn lớp</Button>
        <Button onClick={onExportCSV}>Xuất danh sách ngày</Button>
      </Space>

      <Card>
        <Table
          rowKey="id"
          loading={loading}
          dataSource={rows}
          columns={columns}
          pagination={{ pageSize: 10 }}
          size="middle"
        />
      </Card>
    </Space>
  )
}