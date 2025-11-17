import { useEffect, useMemo, useState } from 'react'
import { Typography, Space, Select, Button, Table, Modal, Form, Input, InputNumber, Tag, message } from 'antd'
import { fetchSchoolYears, fetchClassrooms, createClassroom, updateClassroom, deleteClassroom, fetchUsers } from '../api/client'

const gradeOptions = [
  { label: 'Tất cả', value: '' },
  { label: 'Nhà trẻ', value: 'nhà trẻ' },
  { label: 'Mầm', value: 'mầm' },
  { label: 'Chồi', value: 'chồi' },
  { label: 'Lá', value: 'lá' },
]

export default function Classrooms() {
  const [schoolYears, setSchoolYears] = useState([])
  const [selectedYear, setSelectedYear] = useState('')
  const [selectedGrade, setSelectedGrade] = useState('')
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(false)

  const [createOpen, setCreateOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [createForm] = Form.useForm()
  const [editForm] = Form.useForm()
  const [editing, setEditing] = useState(null)

  const [teachers, setTeachers] = useState([])

  const [me] = useState(() => {
    const token = localStorage.getItem('token')
    let user = null
    try { user = JSON.parse(localStorage.getItem('user') || 'null') } catch { user = null }
    return token ? { ...user, token } : null
  })
  const isAdmin = !!me && me.role === 'admin'

  const teacherOptions = useMemo(() => teachers.map(t => ({ label: t.name || t.email, value: t.id })), [teachers])

  const yearOptions = useMemo(() => {
    const opts = [{ label: 'Tất cả', value: '' }]
    for (const y of schoolYears) opts.push({ label: y.school_year, value: y.school_year })
    return opts
  }, [schoolYears])

  const loadYears = async () => {
    try {
      const res = await fetchSchoolYears()
      setSchoolYears(res)
    } catch (e) {
      message.error('Không thể tải năm học')
    }
  }

  const loadTeachers = async () => {
    try {
      const res = await fetchUsers({ page: 1, limit: 100, role: 'teacher' })
      setTeachers(res.data || [])
    } catch (e) {
      // ignore
    }
  }

  const loadClasses = async () => {
    setLoading(true)
    try {
      const res = await fetchClassrooms({ grade: selectedGrade || undefined, school_year: selectedYear || undefined })
      setClasses(res)
    } catch (e) {
      message.error('Không thể tải danh sách lớp học')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadYears()
    loadTeachers()
  }, [])

  useEffect(() => {
    loadClasses()
  }, [selectedYear, selectedGrade])

  const onCreateClass = async () => {
    try {
      const values = await createForm.validateFields()
      const payload = {
        name: values.name,
        grade: values.grade,
        school_year: values.school_year || selectedYear,
        capacity: values.capacity,
        homeroom_teacher_id: values.teacherId || null,
      }
      await createClassroom(payload)
      setCreateOpen(false)
      createForm.resetFields()
      message.success('Đã tạo lớp học')
      await Promise.all([loadClasses(), loadYears()])
    } catch (e) {
      if (e?.errorFields) return // form validation
      message.error(e?.response?.data?.message || 'Không thể tạo lớp học')
    }
  }

  const onEditClass = async () => {
    if (!editing) return
    try {
      const values = await editForm.validateFields()
      const payload = {
        name: values.name,
        grade: values.grade,
        school_year: values.school_year,
        capacity: values.capacity,
        homeroom_teacher_id: values.teacherId || null,
      }
      await updateClassroom(editing.id, payload)
      setEditOpen(false)
      setEditing(null)
      message.success('Đã cập nhật lớp học')
      await Promise.all([loadClasses(), loadYears()])
    } catch (e) {
      if (e?.errorFields) return
      message.error(e?.response?.data?.message || 'Không thể cập nhật lớp học')
    }
  }

  const onDeleteClass = async (row) => {
    Modal.confirm({
      title: `Xóa lớp: ${row.name}`,
      content: 'Thao tác này sẽ xóa cả ghi danh liên quan (ON DELETE CASCADE). Bạn chắc chắn?',
      okText: 'Xóa',
      cancelText: 'Hủy',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteClassroom(row.id)
          message.success('Đã xóa lớp')
          await Promise.all([loadClasses(), loadYears()])
        } catch (e) {
          message.error(e?.response?.data?.message || 'Không thể xóa lớp học')
        }
      }
    })
  }

  const columns = [
    { title: 'Tên lớp', dataIndex: 'name' },
    { title: 'Khối', dataIndex: 'grade', render: (g) => g ? <Tag color="blue">{g}</Tag> : '-' },
    { title: 'Năm học', dataIndex: 'school_year', render: (y) => <Tag color="geekblue">{y}</Tag> },
    { title: 'Sĩ số tối đa', dataIndex: 'capacity', render: (c) => c ?? '-' },
    { title: 'Giáo viên chủ nhiệm', dataIndex: 'homeroom_teacher_id', render: (id) => {
      const t = teachers.find(x => x.id === id)
      return t ? (t.name || t.email) : '-'
    } },
    {
      title: 'Thao tác',
      render: (_, row) => (
        <Space>
          {isAdmin && (
            <Button onClick={() => { setEditing(row); setEditOpen(true); editForm.setFieldsValue({
              name: row.name,
              grade: row.grade || undefined,
              school_year: row.school_year,
              capacity: row.capacity,
              teacherId: row.homeroom_teacher_id || undefined,
            }) }}>Sửa</Button>
          )}
          {isAdmin && (
            <Button danger onClick={() => onDeleteClass(row)}>Xóa</Button>
          )}
        </Space>
      )
    }
  ]

  return (
    <div>
      <Typography.Title level={3}>Năm học & Lớp học</Typography.Title>
      <Space style={{ marginBottom: 16 }} wrap>
        <Select style={{ width: 200 }} value={selectedYear} options={yearOptions} onChange={setSelectedYear} placeholder="Chọn năm học" />
        <Select style={{ width: 180 }} value={selectedGrade} options={gradeOptions} onChange={setSelectedGrade} placeholder="Lọc theo khối" />
        {isAdmin && (
          <Button type="primary" onClick={() => setCreateOpen(true)}>Thêm lớp</Button>
        )}
      </Space>

      <Table rowKey="id" dataSource={classes} columns={columns} loading={loading} pagination={{ pageSize: 10 }} />

      <Modal title="Tạo lớp học" open={createOpen} onOk={onCreateClass} onCancel={() => setCreateOpen(false)} okText="Tạo" cancelText="Hủy">
        <Form form={createForm} layout="vertical" initialValues={{ school_year: selectedYear || undefined }}>
          <Form.Item label="Tên lớp" name="name" rules={[{ required: true, message: 'Nhập tên lớp' }]}>
            <Input placeholder="Ví dụ: Mầm 1" />
          </Form.Item>
          <Form.Item label="Khối" name="grade" rules={[{ required: true, message: 'Chọn khối' }]}>
            <Select options={gradeOptions.filter(g => g.value)} placeholder="Chọn khối" />
          </Form.Item>
          <Form.Item label="Năm học" name="school_year" rules={[{ required: true, message: 'Nhập năm học (ví dụ: 2024-2025)' }]}>
            <Input placeholder="2024-2025" />
          </Form.Item>
          <Form.Item label="Sĩ số tối đa" name="capacity">
            <InputNumber style={{ width: '100%' }} min={0} max={200} />
          </Form.Item>
          <Form.Item label="Giáo viên chủ nhiệm" name="teacherId">
            <Select allowClear options={teacherOptions} placeholder="Chọn giáo viên" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal title={editing ? `Sửa lớp: ${editing.name}` : 'Sửa lớp'} open={editOpen} onOk={onEditClass} onCancel={() => { setEditOpen(false); setEditing(null) }} okText="Lưu" cancelText="Hủy">
        <Form form={editForm} layout="vertical">
          <Form.Item label="Tên lớp" name="name" rules={[{ required: true, message: 'Nhập tên lớp' }]}>
            <Input />
          </Form.Item>
          <Form.Item label="Khối" name="grade" rules={[{ required: true, message: 'Chọn khối' }]}>
            <Select options={gradeOptions.filter(g => g.value)} />
          </Form.Item>
          <Form.Item label="Năm học" name="school_year" rules={[{ required: true, message: 'Nhập năm học' }]}>
            <Input />
          </Form.Item>
          <Form.Item label="Sĩ số tối đa" name="capacity">
            <InputNumber style={{ width: '100%' }} min={0} max={200} />
          </Form.Item>
          <Form.Item label="Giáo viên chủ nhiệm" name="teacherId">
            <Select allowClear options={teacherOptions} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}