import { useEffect, useMemo, useState, useCallback } from 'react'
import { Card, Space, Typography, Select, Input, Table, Tag, Modal, Button } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { teacherAssignedClassrooms, teacherRoster, teacherChildDetail } from '../api/client'
import dayjs from 'dayjs';

export default function ClassRoster() {
  const [classes, setClasses] = useState([])
  const [selectedClass, setSelectedClass] = useState(undefined)
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [children, setChildren] = useState([])

  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detail, setDetail] = useState(null)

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

  const loadChildren = useCallback(async () => {
    if (!selectedClass) return
    setLoading(true); setError('')
    try {
      const res = await teacherRoster({ classroom_id: selectedClass, q: query })
      setChildren(res || [])
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Không thể tải danh sách trẻ')
    } finally {
      setLoading(false)
    }
  }, [selectedClass, query])

  useEffect(() => { loadClasses() }, [loadClasses])
  useEffect(() => { loadChildren() }, [loadChildren])

  const onOpenDetail = async (child) => {
    setDetailOpen(true)
    setDetailLoading(true)
    setDetail(null)
    try {
      const res = await teacherChildDetail({ classroom_id: selectedClass, child_id: child.id })
      setDetail(res)
    } catch (err) {
      setDetail({ error: err?.response?.data?.message || err?.message || 'Không thể tải chi tiết' })
    } finally {
      setDetailLoading(false)
    }
  }

  const columns = [
    { title: 'Họ tên', dataIndex: 'full_name' },
    { title: 'Ngày sinh',dataIndex: 'birth_date',render: (value) => dayjs(value).format("DD/MM/YYYY")},
    { title: 'Giới tính', dataIndex: 'gender', render: (g) => g === 1 ? <Tag color="magenta">Bé gái</Tag> : g === 0 ? <Tag color="blue">Bé trai</Tag> : '-' },
    { title: 'Chi tiết', render: (_, row) => (<a onClick={() => onOpenDetail(row)}>Xem</a>) },
  ]

  return (
    <Space direction="vertical" style={{ width: '100%' }} size={16}>
      <Typography.Title level={3}>Danh sách lớp</Typography.Title>
      {error && <Typography.Text type="danger">{error}</Typography.Text>}

      <Space wrap>
        <Select style={{ minWidth: 260 }} value={selectedClass} options={classOptions} onChange={setSelectedClass} placeholder="Chọn lớp" />
        <Space.Compact style={{ width: 260 }}>
          <Input
            allowClear
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onPressEnter={() => setQuery(query)}
            placeholder="Tìm kiếm theo tên"
          />
          <Button type="primary" icon={<SearchOutlined />} onClick={() => setQuery(query)} />
        </Space.Compact>
      </Space>

      <Card>
        <Table
          rowKey="id"
          loading={loading}
          dataSource={children}
          columns={columns}
          pagination={{ pageSize: 10 }}
          size="middle"
        />
      </Card>

      <Modal open={detailOpen} onCancel={() => setDetailOpen(false)} footer={null} title="Chi tiết trẻ">
        {detailLoading && <Typography.Text>Đang tải...</Typography.Text>}
        {!detailLoading && detail && !detail.error && (
          <Space direction="vertical">
            <Typography.Text strong>Họ tên: {detail.full_name}</Typography.Text>
            <Typography.Text>Ngày sinh: {dayjs(detail.birth_date).format("DD/MM/YYYY")}</Typography.Text>
            <Typography.Text>Giới tính: {detail.gender === 1 ? 'Bé gái' : detail.gender === 0 ? 'Bé trai' : '-'}</Typography.Text>
            <Typography.Text>Ghi chú sức khỏe: {detail.health_notes || '-'}</Typography.Text>
          </Space>
        )}
        {!detailLoading && detail && detail.error && (
          <Typography.Text type="danger">{detail.error}</Typography.Text>
        )}
      </Modal>
    </Space>
  )
}