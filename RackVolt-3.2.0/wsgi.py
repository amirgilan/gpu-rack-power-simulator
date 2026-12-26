"""Launch with one worker behind a private HTTPS reverse proxy."""
import os
from serve import RackVolt

origin = os.environ['RACKVOLT_ORIGIN']
if not origin.startswith('https://'):
    raise ValueError('Configure a private HTTPS origin')
application = RackVolt(origin)
