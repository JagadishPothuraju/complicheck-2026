"""Bring rule and evaluation fields into alignment with ORM models."""
from alembic import op
import sqlalchemy as sa
revision='0003_model_parity'
down_revision='0002_retrieval_logs'
branch_labels=None
depends_on=None

def upgrade():
    for name, typ in [('clause_text',sa.Text()),('interpretation_note',sa.Text()),('requirement_classification',sa.String(128)),('validation_date',sa.String(64))]:
        op.add_column('compliance_rules',sa.Column(name,typ))
    op.add_column('evaluation_results',sa.Column('retrieval_log_id',sa.String(64)))
    op.add_column('evaluation_results',sa.Column('evidence_quote',sa.Text()))
    for name,typ,default in [('quote_verified',sa.Boolean(),sa.false()),('finding_kind',sa.String(48),'UNCERTAIN'),('missing_items_json',sa.Text(),'[]'),('review_reasons_json',sa.Text(),'[]')]:
        op.add_column('evaluation_results',sa.Column(name,typ,nullable=False,server_default=default))
    op.create_index('ix_evaluation_results_retrieval_log_id','evaluation_results',['retrieval_log_id'])

def downgrade():
    op.drop_index('ix_evaluation_results_retrieval_log_id',table_name='evaluation_results')
    for name in ('review_reasons_json','missing_items_json','finding_kind','quote_verified','evidence_quote','retrieval_log_id'):
        op.drop_column('evaluation_results',name)
    for name in ('validation_date','requirement_classification','interpretation_note','clause_text'):
        op.drop_column('compliance_rules',name)
