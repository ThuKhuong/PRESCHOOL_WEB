import { useEffect, useState, useCallback } from 'react'
import { Card, Col, Row, Space, Typography, Table, Button, message, Tag, Modal } from 'antd'
import { teacherAssignedClassrooms, teacherTodayTasks, teacherMarkAllAttendance } from '../api/client'
import dayjs from "dayjs";

export default function TeacherDashboard() {
  const [loading, setLoading] = useState(false)
  const [classes, setClasses] = useState([])
  const [summaries, setSummaries] = useState([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const [cls, tasks] = await Promise.all([
        teacherAssignedClassrooms(),
        teacherTodayTasks(),
      ])
      setClasses(cls || [])
      setSummaries(tasks || [])
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Không thể tải dữ liệu giáo viên')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    const handler = () => { load() }
    window.addEventListener('auth-changed', handler)
    return () => window.removeEventListener('auth-changed', handler)
  }, [load])

  const onMarkAll = async (classroom_id, status) => {
    try {
      await teacherMarkAllAttendance({ classroom_id, status })
      message.success('Đã cập nhật điểm danh toàn lớp')
      await load()
    } catch (err) {
      message.error(err?.response?.data?.message || err?.message || 'Không thể cập nhật điểm danh')
    }
  }

  const renderSummaryCard = (item) => {
    const classroom = item.classroom
    const s = item.summary
    return (
      <Card key={classroom.id} title={`${classroom.name} (${classroom.school_year})`} extra={<Tag color="blue">Khối: {classroom.grade || 'N/A'}</Tag>} style={{ marginBottom: 16 }}>
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <Space direction="vertical">
              <Typography.Text>Tổng học sinh: {s.total_active}</Typography.Text>
              <Space wrap>
                <Tag color="green">Có mặt: {s.present}</Tag>
                <Tag color="red">Vắng: {s.absent}</Tag>
                <Tag color="gold">Nghỉ phép: {s.excused}</Tag>
                <Tag color="default">Chưa điểm danh: {s.missing}</Tag>
              </Space>
            </Space>
          </Col>
          <Col xs={24} md={12}>
            <Space wrap size="middle">
              <Button onClick={() => onMarkAll(classroom.id, 1)} type="primary">Điểm danh tất cả: Có mặt</Button>
              <Button onClick={() => onMarkAll(classroom.id, 0)} danger>Đánh dấu: Vắng</Button>
              <Button onClick={() => onMarkAll(classroom.id, 2)}>Đánh dấu: Nghỉ phép</Button>
            </Space>
          </Col>
        </Row>

        <div style={{ marginTop: 16 }}>
          <Typography.Text strong>Hoạt động hôm nay</Typography.Text>
        
<Table
  rowKey="id"
  dataSource={s.activities_today || []}
  columns={[
    { 
      title: 'Tiêu đề', 
      dataIndex: 'title', 
      key: 'title',
      render: (value) => <b>{value}</b>
    },
    { 
      title: 'Bắt đầu', 
      dataIndex: 'start_at', 
      key: 'start_at',
      render: (value) => dayjs(value).format("HH:mm")
    },
    { 
      title: 'Kết thúc', 
      dataIndex: 'end_at', 
      key: 'end_at',
      render: (value) => dayjs(value).format("HH:mm")
    },
  ]}
  size="small"
  pagination={false}
  style={{ marginTop: 8 }}
/>

        </div>
      </Card>
    )
  }

  return (
    <div>
      <Typography.Title level={3}>Bảng điều khiển Giáo viên</Typography.Title>
      {error && <Typography.Text type="danger">{error}</Typography.Text>}
      <Typography.Paragraph>Hiển thị lớp được phân công và công việc/nghiệp vụ trong ngày.</Typography.Paragraph>

      <Space direction="vertical" style={{ width: '100%' }}>
        {(summaries || []).map(renderSummaryCard)}
        {(!summaries || summaries.length === 0) && (
          <Card><Typography.Text>Chưa có dữ liệu hôm nay hoặc bạn chưa được phân công lớp.</Typography.Text></Card>
        )}
      </Space>
    </div>
  )
}