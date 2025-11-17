import { useEffect, useState, useCallback } from 'react'
import { Card, Col, Row, Statistic, Table, Typography, Divider, Space, Tag } from 'antd'
import { fetchReportSummary } from '../api/client'

export default function Reports() {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const res = await fetchReportSummary()
      setData(res)
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Không thể tải báo cáo')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    const handler = () => { load() }
    window.addEventListener('auth-changed', handler)
    return () => window.removeEventListener('auth-changed', handler)
  }, [load])

  const assetsCategoryColumns = [
    { title: 'Danh mục', dataIndex: 'category', key: 'category' },
    { title: 'Số lượng', dataIndex: 'count', key: 'count', width: 120 },
  ]

  const topClassroomsColumns = [
    { title: 'Lớp học', dataIndex: 'classroom_name', key: 'classroom_name' },
    { title: 'Số cấp phát', dataIndex: 'count', key: 'count', width: 120 },
  ]

  const topExpensiveAssetsColumns = [
    { title: 'Tài sản', dataIndex: 'name', key: 'name' },
    { title: 'Giá trị', dataIndex: 'unit_cost', key: 'unit_cost', width: 140, render: (v) => (v != null ? Number(v).toLocaleString('vi-VN') : '-') },
  ]

  const topMaintenanceAssetsColumns = [
    { title: 'Tài sản', dataIndex: 'asset_name', key: 'asset_name' },
    { title: 'Tổng chi phí bảo trì', dataIndex: 'total_cost', key: 'total_cost', width: 180, render: (v) => Number(v).toLocaleString('vi-VN') },
  ]

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Typography.Title level={3}>Báo cáo tổng hợp</Typography.Title>
      {error && <Tag color="red">{error}</Tag>}

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={6}>
          <Card loading={loading}>
            <Statistic title="Người dùng" value={data?.users?.total ?? 0} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card loading={loading}>
            <Statistic title="Lớp học" value={data?.classrooms?.total ?? 0} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card loading={loading}>
            <Statistic title="Tài sản" value={data?.assets?.total ?? 0} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card loading={loading}>
            <Statistic title="Bảo trì (bản ghi)" value={data?.maintenance?.total_records ?? 0} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={12}>
          <Card title="Tài sản theo danh mục" loading={loading}>
            <Table size="small" pagination={false} rowKey={(r) => r.category ?? 'unknown'} columns={assetsCategoryColumns} dataSource={data?.assets?.by_category ?? []} />
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card title="Top lớp theo cấp phát" loading={loading}>
            <Table size="small" pagination={false} rowKey={(r) => r.classroom_name} columns={topClassroomsColumns} dataSource={data?.allocations?.top_classrooms ?? []} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={12}>
          <Card title="Top tài sản giá trị" loading={loading}>
            <Table size="small" pagination={false} rowKey={(r) => r.name} columns={topExpensiveAssetsColumns} dataSource={data?.topMetrics?.top_expensive_assets ?? []} />
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card title="Top chi phí bảo trì theo tài sản" loading={loading}>
            <Table size="small" pagination={false} rowKey={(r) => r.asset_name} columns={topMaintenanceAssetsColumns} dataSource={data?.topMetrics?.top_maintenance_cost_assets ?? []} />
          </Card>
        </Col>
      </Row>

      <Divider />

      <Row gutter={[16, 16]}>
        <Col xs={24} md={12}>
          <Card loading={loading}>
            <Statistic title="Tổng giá trị tài sản (ước tính)" value={Number(data?.finance?.total_asset_value ?? 0).toLocaleString('vi-VN')} />
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card loading={loading}>
            <Statistic title="Tổng chi phí bảo trì" value={Number(data?.finance?.total_maintenance_cost ?? 0).toLocaleString('vi-VN')} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={12}>
          <Card title="Chuyên cần">
            <p>{data?.attendance?.available ? 'Đang hiển thị...' : 'Chưa triển khai'}</p>
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card title="Sức khỏe">
            <p>{data?.health?.available ? 'Đang hiển thị...' : 'Chưa triển khai'}</p>
          </Card>
        </Col>
      </Row>
    </Space>
  )
}
