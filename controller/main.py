
import json
import uuid
import imghdr
import requests
from PIL import Image
from io import BytesIO
from base64 import b64decode
from odoo.http import request
from odoo import http,fields, _


class CustomImageController(http.Controller):

    @http.route('/custom_image_save', type='json', auth="public", csrf=False)
    def save_custom_image(self, image_data=None, product_id=None):
        print("\nimage_data-----------", bool(image_data), "\nproduct_id------------", product_id)
        if not image_data or not product_id:
            return {"success": False, "error": "Missing image data or product ID."}

        if "," in image_data:
            print("------if.image_data------")
            image_data = image_data.split(",")[1]

        try:
            decoded_image = b64decode(image_data)
            # print("------try.decoded_image------", decoded_image)
        except Exception as e:
            return {"success": False, "error": f"Image decode error: {str(e)}"}

        # Find draft Sale Order and matching product line
        sale_order = request.env['sale.order'].sudo().search([('state', '=', 'draft')], limit=1)
        print("sale.order>>>>>>>>>>>>", sale_order.id)
        if not sale_order:
            return {"success": False, "error": "No draft sale order found."}

        # # Attach as file in chatter (user can preview file and download)
        # filename = f"CustomImage_{uuid.uuid4().hex}.png"
        # sale_order.message_post(
        #     body="Personalized product image uploaded.",
        #     attachments=[(filename, decoded_image)]
        #     # attachment_ids=[attachment.id]
        # )

        line = request.env['sale.order.line'].sudo().search([
            ('order_id', '=', sale_order.id),
            ('product_id', '=', int(product_id))
        ], order='id desc', limit=1)
        print("sale.order.line>>>>>>>>>>>>", line.id, "\n")
        if not line:
            return {"success": False, "error": "No matching sale order line found."}

        line.write({'product_personalized_image': image_data})
        return {"success": True}


class ImageDownloadController(http.Controller):

    @http.route('/download/image/<int:line_id>', type='http', auth='user')
    def download_image(self, line_id):
        sale_line = request.env['sale.order.line'].sudo().browse(line_id)
        if not sale_line.exists() or not sale_line.product_personalized_image:
            return request.not_found()

        image_data = b64decode(sale_line.product_personalized_image)

        try:
            image = Image.open(BytesIO(image_data))
            file_type = image.format.lower()
            # Detect actual file type
            file_type = imghdr.what(None, image_data)
        except Exception:
            return request.not_found()

        # Example: file_type = 'png', 'jpeg', etc.
        content_type = f'image/{file_type}'
        filename = f'product_personalized_image.{file_type}'
        headers = [
            ('Content-Type', content_type),
            ('Content-Disposition', f'attachment; filename="{filename}"'),
        ]

        return request.make_response(image_data, headers)

# class AIController(http.Controller):
#     # Gemini AI
#     @http.route(['/gpt/gemini'], type='json', auth='public', csrf=False)
#     def ask_gemini(self, message):
#         try:
#             google_api_key = "AIzaSyCyY-NzcBEQBm5czwX4DtMXazYb7SVoNWg"
#             url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={google_api_key}"

#                     # "user_prompt":[{"User Input": message}],
#             headers = {"Content-Type": "application/json"}
#             data = {
#                 "contents": [{
#                     "parts": [{"text": message}],
#                     "role": "user"
#                 }]
#             }
#             response = requests.post(url, json=data, headers=headers)
#             print("\nresponse--------------", response.text)
#             response.raise_for_status()
#             output = response.json()
#             return {
#                 "reply": output["candidates"][0]["content"]["parts"][0]["text"]
#             }
#         except Exception as e:
#             return {
#                 "reply": f"AI error: {str(e)}"
#             }

#     # AI for Image Generation
#     @http.route(['/stable-diffusion/generate-image'], type='json', auth='public', csrf=False)
#     def generate_image(self, message):
#         try:
#             api_key = "sk-gvjplULEA0QHVU9q6UdoKN4uVRIEpiYoLaVetwYbx8Hs7FmI"
#             url = "https://api.stability.ai/v2beta/stable-image/generate/sd3"

#             headers = {
#                 "Authorization": f"Bearer {api_key}",
#                 "Accept": "application/json"
#             }

#             # multipart/form-data must go in 'files' or 'data'
#             files = {
#                 "prompt": (None, message),
#                 "model": (None, "sd3"),
#                 "output_format": (None, "png"),
#                 "aspect_ratio": (None, "1:1"),
#             }

#             print("\n========== Stability AI Request ==========")
#             print("URL:", url)
#             print("Headers:", headers)
#             print("Files (multipart):", files)

#             response = requests.post(url, headers=headers, files=files)

#             print("\n========== Stability AI Response ==========")
#             print("Status Code:", response.status_code)
#             print("Text:", bool(response.text))

#             response.raise_for_status()
#             data = response.json()
#             print("data---------", data)
#             image_url = data.get("image") or data.get("image_url")

#             return {
#                 "image_url": image_url or "",
#                 "error": None
#             }

#         except requests.exceptions.RequestException as e:
#             # Handle specific request exceptions
#             print("Stable Diffusion API request error:", str(e), "\n")
#             return {
#                 "image_url": "",
#                 "error": f"Error generating image: {str(e)}"
#             }

#         except Exception as e:
#             print("Stable Diffusion API error:", str(e), "\n")
#             return {
#                 "image_url": "",
#                 "error": f"Error generating image: {str(e)}"
#             }
