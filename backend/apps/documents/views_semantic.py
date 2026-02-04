from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.documents.vector.search import semantic_search
from apps.documents.serializers import DocumentSerializer


class DocumentSemanticSearchAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        query = request.data.get("query")

        if not query:
            return Response(
                {"detail": "query is required"},
                status=400
            )

        results = semantic_search(
            query=query,
            user=request.user,
        )

        documents = [item["document"] for item in results]
        scores = {item["document"].id: item["score"] for item in results}

        data = DocumentSerializer(documents, many=True).data

        # attach score
        for item in data:
            item["score"] = round(scores[item["id"]], 4)

        return Response(data)
